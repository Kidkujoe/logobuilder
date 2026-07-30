import { type ListDownloadedFontsResult } from "../schemas.js";
export type ListDownloadedFontsRequest = Readonly<{
    projectRoot: string;
}>;
export type ListDownloadedFontsDependencies = Readonly<{
    clock: () => Date;
    maxFileBytes?: number;
}>;
export declare function listDownloadedFonts(request: ListDownloadedFontsRequest, dependencies: ListDownloadedFontsDependencies): Promise<ListDownloadedFontsResult>;
//# sourceMappingURL=inventory.d.ts.map