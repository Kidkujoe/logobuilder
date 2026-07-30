import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, readdir, realpath, } from "node:fs/promises";
import path from "node:path";
import { DownloadProvenanceSchema, ListDownloadedFontsResultSchema, } from "../schemas.js";
import { verifyLicenseEvidence } from "../licensing/classify.js";
import { LicenseMetadataSchema, } from "./download.js";
import { MAX_FONT_BINARY_BYTES } from "./font-safety.js";
import { assertCanonicalExistingRoot, pathImplementationForRoot, pathIsInside, resolveInsideProject, validateRelativeProjectPath, } from "./path-safety.js";
const INVENTORY_RELATIVE_PATH = path.join(".fonts", "fontshare");
const MAX_METADATA_BYTES = 1024 * 1024;
function errorCode(error) {
    return typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;
}
function isMissing(error) {
    return errorCode(error) === "ENOENT";
}
function sameIdentity(left, right) {
    return (left.dev === right.dev &&
        left.ino === right.ino &&
        left.size === right.size &&
        left.mtimeMs === right.mtimeMs &&
        left.ctimeMs === right.ctimeMs &&
        left.isFile() &&
        right.isFile());
}
function compareText(left, right) {
    const foldedLeft = left.normalize("NFC").toLowerCase();
    const foldedRight = right.normalize("NFC").toLowerCase();
    if (foldedLeft < foldedRight)
        return -1;
    if (foldedLeft > foldedRight)
        return 1;
    return left < right ? -1 : left > right ? 1 : 0;
}
function checkedByteLimit(value) {
    if (!Number.isSafeInteger(value) || value < 1) {
        throw new RangeError("Inventory file byte limit must be a positive safe integer");
    }
    return value;
}
async function readBoundedRegularFile(filePath, maxBytes) {
    const before = await lstat(filePath);
    if (!before.isFile() ||
        before.isSymbolicLink() ||
        before.size > maxBytes) {
        throw new Error("not a bounded regular file");
    }
    const handle = await open(filePath, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    let result;
    let failure;
    try {
        const opened = await handle.stat();
        if (!sameIdentity(before, opened)) {
            throw new Error("file identity changed while opening");
        }
        const chunks = [];
        let total = 0;
        const buffer = Buffer.allocUnsafe(Math.min(64 * 1024, maxBytes));
        while (true) {
            const read = await handle.read(buffer, 0, buffer.byteLength, null);
            if (read.bytesRead === 0)
                break;
            total += read.bytesRead;
            if (total > maxBytes) {
                throw new Error("file exceeded its byte limit");
            }
            chunks.push(Buffer.from(buffer.subarray(0, read.bytesRead)));
        }
        const after = await handle.stat();
        if (!sameIdentity(opened, after)) {
            throw new Error("file identity changed while reading");
        }
        result = Buffer.concat(chunks, total);
    }
    catch (error) {
        failure = error;
    }
    try {
        await handle.close();
    }
    catch (error) {
        failure ??= error;
    }
    if (failure !== undefined || result === undefined) {
        throw failure ?? new Error("file read failed");
    }
    return result;
}
async function readMetadataFile(filePath) {
    const bytes = await readBoundedRegularFile(filePath, MAX_METADATA_BYTES);
    try {
        return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    }
    catch {
        throw new Error("metadata was not valid UTF-8 JSON");
    }
}
async function inspectMetadata(directory) {
    const provenance = DownloadProvenanceSchema.parse(await readMetadataFile(path.join(directory, "provenance.json")));
    const license = LicenseMetadataSchema.parse(await readMetadataFile(path.join(directory, "license.json")));
    verifyLicenseEvidence(provenance.license);
    verifyLicenseEvidence({
        class: license.class,
        sourceUrl: license.sourceUrl,
        ambiguous: false,
        redistributable: license.redistributable,
        ...(license.evidenceText === undefined
            ? {}
            : { evidenceText: license.evidenceText }),
        retrievedAt: license.retrievedAt,
    });
    const expectedDownloadUrl = `https://api.fontshare.com/v2/fonts/download/${provenance.familyId}`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(provenance.familyId) ||
        provenance.provider !== "api" ||
        provenance.sourceUrl !== expectedDownloadUrl ||
        license.familyId !== provenance.familyId ||
        license.class !== provenance.license.class ||
        license.sourceUrl !== provenance.license.sourceUrl ||
        license.retrievedAt !== provenance.license.retrievedAt ||
        license.redistributable !== provenance.license.redistributable ||
        license.evidenceText !== provenance.license.evidenceText) {
        throw new Error("license metadata did not match provenance");
    }
    return { provenance, license };
}
function safeFilePath(projectRoot, familyDirectory, relativePath) {
    const implementation = pathImplementationForRoot(projectRoot);
    validateRelativeProjectPath(implementation, relativePath);
    if (implementation.basename(relativePath) !== relativePath) {
        throw new Error("unsafe path: downloaded files must be direct children");
    }
    const candidate = implementation.resolve(familyDirectory, relativePath);
    if (!pathIsInside(implementation, familyDirectory, candidate) ||
        candidate === familyDirectory) {
        throw new Error("unsafe path");
    }
    return candidate;
}
async function inspectInventoryFile(projectRoot, familyDirectory, record, maxBytes, warnings) {
    const filePath = safeFilePath(projectRoot, familyDirectory, record.relativePath);
    let stat;
    try {
        stat = await lstat(filePath);
    }
    catch (error) {
        if (isMissing(error)) {
            return { ...record, status: "missing" };
        }
        warnings.push(`${record.relativePath}: the downloaded file could not be inspected.`);
        return { ...record, status: "missing" };
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
        warnings.push(`${record.relativePath}: a symbolic link or non-regular file was not followed.`);
        return { ...record, status: "missing" };
    }
    if (stat.size > maxBytes) {
        throw new Error("downloaded file exceeded the inventory hash limit");
    }
    const bytes = await readBoundedRegularFile(filePath, maxBytes);
    const actualHash = {
        algorithm: "sha256",
        value: createHash("sha256").update(bytes).digest("hex"),
    };
    const status = actualHash.value === record.hash.value.toLowerCase() &&
        bytes.byteLength === record.bytes
        ? "valid"
        : "modified";
    return {
        ...record,
        status,
        actualBytes: bytes.byteLength,
        actualHash,
    };
}
async function inspectFamily(projectRoot, directory, relativeDirectory, maxBytes) {
    const metadata = await inspectMetadata(directory);
    const warnings = [];
    const files = [];
    for (const record of metadata.provenance.files) {
        files.push(await inspectInventoryFile(projectRoot, directory, record, maxBytes, warnings));
    }
    warnings.sort(compareText);
    return {
        directory: relativeDirectory,
        provenance: metadata.provenance,
        files,
        warnings,
    };
}
export async function listDownloadedFonts(request, dependencies) {
    const projectRoot = await assertCanonicalExistingRoot(request.projectRoot);
    const maxBytes = checkedByteLimit(dependencies.maxFileBytes ?? MAX_FONT_BINARY_BYTES);
    const safeInventory = await resolveInsideProject(projectRoot, INVENTORY_RELATIVE_PATH);
    const scannedAt = dependencies.clock().toISOString();
    if (Number.isNaN(Date.parse(scannedAt))) {
        throw new RangeError("Inventory clock must return a valid date");
    }
    const families = [];
    const warnings = [];
    let inventoryStat;
    try {
        inventoryStat = await lstat(safeInventory.absolutePath);
    }
    catch (error) {
        if (isMissing(error)) {
            return ListDownloadedFontsResultSchema.parse({
                inventory: { projectRoot, scannedAt, families },
                warnings,
            });
        }
        throw error;
    }
    const canonicalInventory = await realpath(safeInventory.absolutePath);
    if (!inventoryStat.isDirectory() ||
        inventoryStat.isSymbolicLink() ||
        canonicalInventory !== safeInventory.absolutePath) {
        throw new Error("font inventory root was not a canonical directory");
    }
    const entries = await readdir(safeInventory.absolutePath, {
        withFileTypes: true,
    });
    entries.sort((left, right) => compareText(left.name, right.name));
    for (const entry of entries) {
        const directory = path.join(safeInventory.absolutePath, entry.name);
        const relativeDirectory = path.join(INVENTORY_RELATIVE_PATH, entry.name);
        try {
            const stat = await lstat(directory);
            if (stat.isSymbolicLink()) {
                warnings.push(`${relativeDirectory}: filesystem links are not followed.`);
                continue;
            }
            if (!stat.isDirectory())
                continue;
            const canonical = await realpath(directory);
            if (canonical !== directory) {
                warnings.push(`${relativeDirectory}: non-canonical directories are not followed.`);
                continue;
            }
            families.push(await inspectFamily(projectRoot, directory, relativeDirectory, maxBytes));
        }
        catch (error) {
            const message = errorCode(error) === "UNSAFE_PATH" ||
                (error instanceof Error && /unsafe path/i.test(error.message))
                ? "contains an unsafe path"
                : "contains malformed or unsafe metadata";
            warnings.push(`${relativeDirectory}: ${message}.`);
        }
    }
    families.sort((left, right) => compareText(left.directory, right.directory));
    warnings.sort(compareText);
    return ListDownloadedFontsResultSchema.parse({
        inventory: { projectRoot, scannedAt, families },
        warnings,
    });
}
//# sourceMappingURL=inventory.js.map