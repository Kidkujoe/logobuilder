import { createHash } from "node:crypto";
export const SIL_OFL_1_1_SOURCE_URL = "https://openfontlicense.org/documents/OFL.txt";
const SIL_OFL_1_1_TITLE_BLOCK = `-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------`;
const SIL_OFL_1_1_LICENSE_TEXT = `PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.`;
/**
 * The immutable portion of the official OFL document, beginning at the
 * canonical separator and ending at the final disclaimer.
 */
export const SIL_OFL_1_1_BODY = `${SIL_OFL_1_1_TITLE_BLOCK}\n\n${SIL_OFL_1_1_LICENSE_TEXT}`;
const SIL_OFL_1_1_DECLARATION = `This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://openfontlicense.org`;
/**
 * The official OFL 1.1 document template. Real font archives substitute the
 * copyright-holder, date, URL/email, and reserved-name placeholders.
 */
export const SIL_OFL_1_1_TEXT = `Copyright (c) <dates>, <Copyright Holder> (<URL|email>),
with Reserved Font Name <Reserved Font Name>.

Copyright (c) <dates>, <additional Copyright Holder> (<URL|email>),
with Reserved Font Name <additional Reserved Font Name>.

Copyright (c) <dates>, <additional Copyright Holder> (<URL|email>).

${SIL_OFL_1_1_DECLARATION}

${SIL_OFL_1_1_BODY}`;
function normalizeDocument(text) {
    return text
        .normalize("NFKC")
        .replace(/^\uFEFF/, "")
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map((line) => line.trimEnd())
        .join("\n")
        .replace(/\n+$/g, "");
}
function documentHash(text) {
    return createHash("sha256")
        .update(text, "utf8")
        .digest("hex");
}
const CANONICAL_BODY_HASH = "6f9807a7127177a76fae2209e11f4b90d01a50cbfdb3dfe5704c2dcb2c68a3d1";
if (documentHash(normalizeDocument(SIL_OFL_1_1_BODY)) !==
    CANONICAL_BODY_HASH) {
    throw new Error("The bundled canonical SIL OFL 1.1 body changed.");
}
const COPYRIGHT_LINE = /^Copyright \(c\) (?<dates>\d{4}(?:\s*[-–]\s*\d{4})?),? (?<holder>[^(),:;\r\n]+) \((?<contact>[^(),;\s\r\n]+)\)(?<ending>[,.])$/u;
const RESERVED_NAME_LINE = /^with Reserved Font Name (?<names>.+)\.$/u;
const CONTROLLED_NAME = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &'’.+/_-]*$/u;
const CONTROLLED_HOLDER_NAME = /^[\p{L}\p{M}][\p{L}\p{M}\p{N} &'’.+/_-]*$/u;
const CONTROLLED_EMAIL = /^[A-Z0-9.!#$%&'*+/=?^_{}|~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/iu;
const QUOTED_RESERVED_NAME = /"([^"\r\n]+)"/gu;
const KNOWN_SIL_PLACEHOLDER_ENTRIES = new Set([
    `Copyright (c) <dates>, <Copyright Holder> (<URL|email>),
with Reserved Font Name <Reserved Font Name>.`,
    `Copyright (c) <dates>, <additional Copyright Holder> (<URL|email>),
with Reserved Font Name <additional Reserved Font Name>.`,
    "Copyright (c) <dates>, <additional Copyright Holder> (<URL|email>).",
]);
function isControlledContact(value) {
    if (CONTROLLED_EMAIL.test(value)) {
        return true;
    }
    try {
        const url = new URL(value);
        return (url.protocol === "https:" &&
            url.username === "" &&
            url.password === "" &&
            url.hostname !== "");
    }
    catch {
        return false;
    }
}
function isControlledReservedNames(value) {
    const names = [...value.matchAll(QUOTED_RESERVED_NAME)];
    return (names.length > 0 &&
        names.map((match) => match[0]).join(", ") === value &&
        names.every((match) => {
            const name = match[1] ?? "";
            return name.length <= 200 && CONTROLLED_NAME.test(name);
        }));
}
function isCopyrightParagraph(paragraph) {
    if (KNOWN_SIL_PLACEHOLDER_ENTRIES.has(paragraph)) {
        return true;
    }
    const lines = paragraph.split("\n");
    if (lines.length > 2) {
        return false;
    }
    const copyright = COPYRIGHT_LINE.exec(lines[0] ?? "");
    if (copyright?.groups === undefined ||
        !CONTROLLED_HOLDER_NAME.test(copyright.groups.holder ?? "") ||
        (copyright.groups.holder ?? "").length > 300 ||
        !isControlledContact(copyright.groups.contact ?? "")) {
        return false;
    }
    const reservedNameLine = lines[1];
    if (reservedNameLine === undefined) {
        return copyright.groups.ending === ".";
    }
    const reserved = RESERVED_NAME_LINE.exec(reservedNameLine);
    return (copyright.groups.ending === "," &&
        reserved?.groups !== undefined &&
        isControlledReservedNames(reserved.groups.names ?? ""));
}
function isControlledCopyrightSection(section) {
    const lines = section.split("\n");
    let entries = 0;
    for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index];
        if (line === "") {
            continue;
        }
        const continuation = lines[index + 1];
        const entry = continuation?.startsWith("with Reserved Font Name ") === true
            ? `${line}\n${continuation}`
            : line;
        if (!isCopyrightParagraph(entry)) {
            return false;
        }
        if (entry !== line) {
            index += 1;
        }
        entries += 1;
    }
    return entries > 0;
}
function isControlledPreface(preface) {
    const declarationStart = preface.lastIndexOf(`\n\n${SIL_OFL_1_1_DECLARATION}`);
    if (declarationStart < 0) {
        return false;
    }
    if (preface.slice(declarationStart + 2) !==
        SIL_OFL_1_1_DECLARATION) {
        return false;
    }
    const copyrightSection = preface.slice(0, declarationStart);
    if (copyrightSection === "" ||
        copyrightSection.startsWith("\n") ||
        copyrightSection.endsWith("\n")) {
        return false;
    }
    return isControlledCopyrightSection(copyrightSection);
}
export function isCanonicalSilOfl11Document(text) {
    const normalized = normalizeDocument(text);
    const bodyStart = normalized.indexOf(SIL_OFL_1_1_TITLE_BLOCK);
    if (bodyStart <= 0 ||
        normalized.indexOf(SIL_OFL_1_1_TITLE_BLOCK, bodyStart + 1) !== -1) {
        return false;
    }
    const preface = normalized.slice(0, bodyStart).replace(/\n+$/g, "");
    const body = normalized.slice(bodyStart);
    return (isControlledPreface(preface) &&
        documentHash(body) === CANONICAL_BODY_HASH);
}
//# sourceMappingURL=ofl-1.1.js.map