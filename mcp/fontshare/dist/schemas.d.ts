import { z } from "zod";
export declare const HttpsUrlSchema: z.ZodEffects<z.ZodString, string, string>;
export declare const RetrievedAtSchema: z.ZodString;
export declare const ProviderSchema: z.ZodEnum<["api", "official-site"]>;
export declare const LicenseClassSchema: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
export declare const LicenseEvidenceSchema: z.ZodEffects<z.ZodObject<{
    class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
    sourceUrl: z.ZodEffects<z.ZodString, string, string>;
    ambiguous: z.ZodBoolean;
    redistributable: z.ZodOptional<z.ZodBoolean>;
    evidenceText: z.ZodOptional<z.ZodString>;
    retrievedAt: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
    sourceUrl: string;
    ambiguous: boolean;
    redistributable?: boolean | undefined;
    evidenceText?: string | undefined;
    retrievedAt?: string | undefined;
}, {
    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
    sourceUrl: string;
    ambiguous: boolean;
    redistributable?: boolean | undefined;
    evidenceText?: string | undefined;
    retrievedAt?: string | undefined;
}>, {
    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
    sourceUrl: string;
    ambiguous: boolean;
    redistributable?: boolean | undefined;
    evidenceText?: string | undefined;
    retrievedAt?: string | undefined;
}, {
    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
    sourceUrl: string;
    ambiguous: boolean;
    redistributable?: boolean | undefined;
    evidenceText?: string | undefined;
    retrievedAt?: string | undefined;
}>;
export declare const FontFormatSchema: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
export declare const VariableAxisSchema: z.ZodEffects<z.ZodObject<{
    tag: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    min: z.ZodNumber;
    default: z.ZodNumber;
    max: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    tag: string;
    min: number;
    default: number;
    max: number;
    name?: string | undefined;
}, {
    tag: string;
    min: number;
    default: number;
    max: number;
    name?: string | undefined;
}>, {
    tag: string;
    min: number;
    default: number;
    max: number;
    name?: string | undefined;
}, {
    tag: string;
    min: number;
    default: number;
    max: number;
    name?: string | undefined;
}>;
export declare const FontStyleSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    weight: z.ZodOptional<z.ZodNumber>;
    width: z.ZodOptional<z.ZodNumber>;
    slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
    variable: z.ZodOptional<z.ZodBoolean>;
    axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
        tag: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        min: z.ZodNumber;
        default: z.ZodNumber;
        max: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }>, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }>, "many">>;
    formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
    features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
}, "strict", z.ZodTypeAny, {
    name: string;
    id: string;
    weight?: number | undefined;
    width?: number | undefined;
    slant?: "normal" | "italic" | "oblique" | undefined;
    variable?: boolean | undefined;
    axes?: {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }[] | undefined;
    formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
    features?: string[] | undefined;
    specimenUrl?: string | undefined;
    downloadUrl?: string | undefined;
}, {
    name: string;
    id: string;
    weight?: number | undefined;
    width?: number | undefined;
    slant?: "normal" | "italic" | "oblique" | undefined;
    variable?: boolean | undefined;
    axes?: {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }[] | undefined;
    formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
    features?: string[] | undefined;
    specimenUrl?: string | undefined;
    downloadUrl?: string | undefined;
}>;
export declare const FontFamilySchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    styles: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        weight: z.ZodOptional<z.ZodNumber>;
        width: z.ZodOptional<z.ZodNumber>;
        slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
        variable: z.ZodOptional<z.ZodBoolean>;
        axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strict", z.ZodTypeAny, {
        name: string;
        id: string;
        weight?: number | undefined;
        width?: number | undefined;
        slant?: "normal" | "italic" | "oblique" | undefined;
        variable?: boolean | undefined;
        axes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        downloadUrl?: string | undefined;
    }, {
        name: string;
        id: string;
        weight?: number | undefined;
        width?: number | undefined;
        slant?: "normal" | "italic" | "oblique" | undefined;
        variable?: boolean | undefined;
        axes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        downloadUrl?: string | undefined;
    }>, "many">;
    familyUrl: z.ZodEffects<z.ZodString, string, string>;
    specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    classification: z.ZodOptional<z.ZodString>;
    foundry: z.ZodOptional<z.ZodString>;
    weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
    widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
    variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
        tag: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        min: z.ZodNumber;
        default: z.ZodNumber;
        max: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }>, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }>, "many">>;
    scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    license: z.ZodEffects<z.ZodObject<{
        class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
        sourceUrl: z.ZodEffects<z.ZodString, string, string>;
        ambiguous: z.ZodBoolean;
        redistributable: z.ZodOptional<z.ZodBoolean>;
        evidenceText: z.ZodOptional<z.ZodString>;
        retrievedAt: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>;
    provider: z.ZodEnum<["api", "official-site"]>;
    retrievedAt: z.ZodString;
}, "strict", z.ZodTypeAny, {
    provider: "api" | "official-site";
    retrievedAt: string;
    name: string;
    id: string;
    styles: {
        name: string;
        id: string;
        weight?: number | undefined;
        width?: number | undefined;
        slant?: "normal" | "italic" | "oblique" | undefined;
        variable?: boolean | undefined;
        axes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        downloadUrl?: string | undefined;
    }[];
    familyUrl: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    features?: string[] | undefined;
    specimenUrl?: string | undefined;
    classification?: string | undefined;
    foundry?: string | undefined;
    weights?: number[] | undefined;
    widths?: number[] | undefined;
    variableAxes?: {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }[] | undefined;
    scripts?: string[] | undefined;
    languages?: string[] | undefined;
}, {
    provider: "api" | "official-site";
    retrievedAt: string;
    name: string;
    id: string;
    styles: {
        name: string;
        id: string;
        weight?: number | undefined;
        width?: number | undefined;
        slant?: "normal" | "italic" | "oblique" | undefined;
        variable?: boolean | undefined;
        axes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        downloadUrl?: string | undefined;
    }[];
    familyUrl: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    features?: string[] | undefined;
    specimenUrl?: string | undefined;
    classification?: string | undefined;
    foundry?: string | undefined;
    weights?: number[] | undefined;
    widths?: number[] | undefined;
    variableAxes?: {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }[] | undefined;
    scripts?: string[] | undefined;
    languages?: string[] | undefined;
}>;
export declare const FontSummarySchema: z.ZodObject<Pick<{
    id: z.ZodString;
    name: z.ZodString;
    styles: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        weight: z.ZodOptional<z.ZodNumber>;
        width: z.ZodOptional<z.ZodNumber>;
        slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
        variable: z.ZodOptional<z.ZodBoolean>;
        axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strict", z.ZodTypeAny, {
        name: string;
        id: string;
        weight?: number | undefined;
        width?: number | undefined;
        slant?: "normal" | "italic" | "oblique" | undefined;
        variable?: boolean | undefined;
        axes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        downloadUrl?: string | undefined;
    }, {
        name: string;
        id: string;
        weight?: number | undefined;
        width?: number | undefined;
        slant?: "normal" | "italic" | "oblique" | undefined;
        variable?: boolean | undefined;
        axes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        downloadUrl?: string | undefined;
    }>, "many">;
    familyUrl: z.ZodEffects<z.ZodString, string, string>;
    specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    classification: z.ZodOptional<z.ZodString>;
    foundry: z.ZodOptional<z.ZodString>;
    weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
    widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
    variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
        tag: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        min: z.ZodNumber;
        default: z.ZodNumber;
        max: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }>, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }, {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }>, "many">>;
    scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    license: z.ZodEffects<z.ZodObject<{
        class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
        sourceUrl: z.ZodEffects<z.ZodString, string, string>;
        ambiguous: z.ZodBoolean;
        redistributable: z.ZodOptional<z.ZodBoolean>;
        evidenceText: z.ZodOptional<z.ZodString>;
        retrievedAt: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>;
    provider: z.ZodEnum<["api", "official-site"]>;
    retrievedAt: z.ZodString;
}, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
    styleCount: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    provider: "api" | "official-site";
    retrievedAt: string;
    name: string;
    id: string;
    familyUrl: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    styleCount: number;
    specimenUrl?: string | undefined;
    classification?: string | undefined;
    foundry?: string | undefined;
    weights?: number[] | undefined;
    widths?: number[] | undefined;
    variableAxes?: {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }[] | undefined;
    scripts?: string[] | undefined;
    languages?: string[] | undefined;
}, {
    provider: "api" | "official-site";
    retrievedAt: string;
    name: string;
    id: string;
    familyUrl: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    styleCount: number;
    specimenUrl?: string | undefined;
    classification?: string | undefined;
    foundry?: string | undefined;
    weights?: number[] | undefined;
    widths?: number[] | undefined;
    variableAxes?: {
        tag: string;
        min: number;
        default: number;
        max: number;
        name?: string | undefined;
    }[] | undefined;
    scripts?: string[] | undefined;
    languages?: string[] | undefined;
}>;
export declare const ProviderWarningCodeSchema: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
export declare const ProviderWarningSchema: z.ZodObject<{
    code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
    message: z.ZodString;
    provider: z.ZodEnum<["api", "official-site"]>;
    sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strict", z.ZodTypeAny, {
    provider: "api" | "official-site";
    code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
    message: string;
    sourceUrl?: string | undefined;
    missingFields?: string[] | undefined;
}, {
    provider: "api" | "official-site";
    code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
    message: string;
    sourceUrl?: string | undefined;
    missingFields?: string[] | undefined;
}>;
export declare const FileHashSchema: z.ZodObject<{
    algorithm: z.ZodLiteral<"sha256">;
    value: z.ZodString;
}, "strict", z.ZodTypeAny, {
    value: string;
    algorithm: "sha256";
}, {
    value: string;
    algorithm: "sha256";
}>;
export declare const DownloadedFileSchema: z.ZodObject<{
    relativePath: z.ZodEffects<z.ZodString, string, string>;
    format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
    bytes: z.ZodNumber;
    hash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
}, "strict", z.ZodTypeAny, {
    format: "ttf" | "otf" | "woff" | "woff2";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
}, {
    format: "ttf" | "otf" | "woff" | "woff2";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
}>;
export declare const DownloadProvenanceSchema: z.ZodObject<{
    familyId: z.ZodString;
    familyName: z.ZodString;
    styleIds: z.ZodArray<z.ZodString, "many">;
    sourceUrl: z.ZodEffects<z.ZodString, string, string>;
    provider: z.ZodEnum<["api", "official-site"]>;
    downloadedAt: z.ZodString;
    license: z.ZodEffects<z.ZodObject<{
        class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
        sourceUrl: z.ZodEffects<z.ZodString, string, string>;
        ambiguous: z.ZodBoolean;
        redistributable: z.ZodOptional<z.ZodBoolean>;
        evidenceText: z.ZodOptional<z.ZodString>;
        retrievedAt: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>;
    files: z.ZodArray<z.ZodObject<{
        relativePath: z.ZodEffects<z.ZodString, string, string>;
        format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
        bytes: z.ZodNumber;
        hash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    }, "strict", z.ZodTypeAny, {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }, {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    familyId: string;
    provider: "api" | "official-site";
    sourceUrl: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    familyName: string;
    styleIds: string[];
    downloadedAt: string;
    files: {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }[];
}, {
    familyId: string;
    provider: "api" | "official-site";
    sourceUrl: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    familyName: string;
    styleIds: string[];
    downloadedAt: string;
    files: {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }[];
}>;
export declare const InventoryFileStatusSchema: z.ZodEnum<["valid", "modified", "missing"]>;
export declare const LocalInventoryFileSchema: z.ZodEffects<z.ZodDiscriminatedUnion<"status", [z.ZodObject<{
    relativePath: z.ZodEffects<z.ZodString, string, string>;
    format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
    bytes: z.ZodNumber;
    hash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
} & {
    status: z.ZodLiteral<"valid">;
    actualBytes: z.ZodNumber;
    actualHash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
}, "strict", z.ZodTypeAny, {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "valid";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
}, {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "valid";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
}>, z.ZodObject<{
    relativePath: z.ZodEffects<z.ZodString, string, string>;
    format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
    bytes: z.ZodNumber;
    hash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
} & {
    status: z.ZodLiteral<"modified">;
    actualBytes: z.ZodNumber;
    actualHash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
}, "strict", z.ZodTypeAny, {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "modified";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
}, {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "modified";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
}>, z.ZodObject<{
    relativePath: z.ZodEffects<z.ZodString, string, string>;
    format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
    bytes: z.ZodNumber;
    hash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
} & {
    status: z.ZodLiteral<"missing">;
}, "strict", z.ZodTypeAny, {
    format: "ttf" | "otf" | "woff" | "woff2";
    status: "missing";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
}, {
    format: "ttf" | "otf" | "woff" | "woff2";
    status: "missing";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
}>]>, {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "valid";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
} | {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "modified";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
} | {
    format: "ttf" | "otf" | "woff" | "woff2";
    status: "missing";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
}, {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "valid";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
} | {
    format: "ttf" | "otf" | "woff" | "woff2";
    actualHash: {
        value: string;
        algorithm: "sha256";
    };
    status: "modified";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
    actualBytes: number;
} | {
    format: "ttf" | "otf" | "woff" | "woff2";
    status: "missing";
    relativePath: string;
    bytes: number;
    hash: {
        value: string;
        algorithm: "sha256";
    };
}>;
export declare const LocalFontInventoryEntrySchema: z.ZodEffects<z.ZodObject<{
    directory: z.ZodEffects<z.ZodString, string, string>;
    provenance: z.ZodObject<{
        familyId: z.ZodString;
        familyName: z.ZodString;
        styleIds: z.ZodArray<z.ZodString, "many">;
        sourceUrl: z.ZodEffects<z.ZodString, string, string>;
        provider: z.ZodEnum<["api", "official-site"]>;
        downloadedAt: z.ZodString;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        files: z.ZodArray<z.ZodObject<{
            relativePath: z.ZodEffects<z.ZodString, string, string>;
            format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
            bytes: z.ZodNumber;
            hash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        }, "strict", z.ZodTypeAny, {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }, {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    }, {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    }>;
    files: z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"status", [z.ZodObject<{
        relativePath: z.ZodEffects<z.ZodString, string, string>;
        format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
        bytes: z.ZodNumber;
        hash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    } & {
        status: z.ZodLiteral<"valid">;
        actualBytes: z.ZodNumber;
        actualHash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    }, "strict", z.ZodTypeAny, {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    }, {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    }>, z.ZodObject<{
        relativePath: z.ZodEffects<z.ZodString, string, string>;
        format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
        bytes: z.ZodNumber;
        hash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    } & {
        status: z.ZodLiteral<"modified">;
        actualBytes: z.ZodNumber;
        actualHash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    }, "strict", z.ZodTypeAny, {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    }, {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    }>, z.ZodObject<{
        relativePath: z.ZodEffects<z.ZodString, string, string>;
        format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
        bytes: z.ZodNumber;
        hash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    } & {
        status: z.ZodLiteral<"missing">;
    }, "strict", z.ZodTypeAny, {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }, {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }>]>, {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }, {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }>, "many">;
    warnings: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    files: ({
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    })[];
    directory: string;
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
}, {
    files: ({
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    })[];
    directory: string;
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
}>, {
    files: ({
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    })[];
    directory: string;
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
}, {
    files: ({
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "valid";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        actualHash: {
            value: string;
            algorithm: "sha256";
        };
        status: "modified";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
        actualBytes: number;
    } | {
        format: "ttf" | "otf" | "woff" | "woff2";
        status: "missing";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    })[];
    directory: string;
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
}>;
export declare const LocalFontInventorySchema: z.ZodObject<{
    projectRoot: z.ZodEffects<z.ZodString, string, string>;
    scannedAt: z.ZodString;
    families: z.ZodArray<z.ZodEffects<z.ZodObject<{
        directory: z.ZodEffects<z.ZodString, string, string>;
        provenance: z.ZodObject<{
            familyId: z.ZodString;
            familyName: z.ZodString;
            styleIds: z.ZodArray<z.ZodString, "many">;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            provider: z.ZodEnum<["api", "official-site"]>;
            downloadedAt: z.ZodString;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            files: z.ZodArray<z.ZodObject<{
                relativePath: z.ZodEffects<z.ZodString, string, string>;
                format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
                bytes: z.ZodNumber;
                hash: z.ZodObject<{
                    algorithm: z.ZodLiteral<"sha256">;
                    value: z.ZodString;
                }, "strict", z.ZodTypeAny, {
                    value: string;
                    algorithm: "sha256";
                }, {
                    value: string;
                    algorithm: "sha256";
                }>;
            }, "strict", z.ZodTypeAny, {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }, {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }>, "many">;
        }, "strict", z.ZodTypeAny, {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        }, {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        }>;
        files: z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"status", [z.ZodObject<{
            relativePath: z.ZodEffects<z.ZodString, string, string>;
            format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
            bytes: z.ZodNumber;
            hash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        } & {
            status: z.ZodLiteral<"valid">;
            actualBytes: z.ZodNumber;
            actualHash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        }, "strict", z.ZodTypeAny, {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        }, {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        }>, z.ZodObject<{
            relativePath: z.ZodEffects<z.ZodString, string, string>;
            format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
            bytes: z.ZodNumber;
            hash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        } & {
            status: z.ZodLiteral<"modified">;
            actualBytes: z.ZodNumber;
            actualHash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        }, "strict", z.ZodTypeAny, {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        }, {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        }>, z.ZodObject<{
            relativePath: z.ZodEffects<z.ZodString, string, string>;
            format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
            bytes: z.ZodNumber;
            hash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        } & {
            status: z.ZodLiteral<"missing">;
        }, "strict", z.ZodTypeAny, {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }, {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }>]>, {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }, {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }>, "many">;
        warnings: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        files: ({
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        })[];
        directory: string;
        provenance: {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        };
        warnings: string[];
    }, {
        files: ({
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        })[];
        directory: string;
        provenance: {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        };
        warnings: string[];
    }>, {
        files: ({
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        })[];
        directory: string;
        provenance: {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        };
        warnings: string[];
    }, {
        files: ({
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        })[];
        directory: string;
        provenance: {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        };
        warnings: string[];
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    projectRoot: string;
    scannedAt: string;
    families: {
        files: ({
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        })[];
        directory: string;
        provenance: {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        };
        warnings: string[];
    }[];
}, {
    projectRoot: string;
    scannedAt: string;
    families: {
        files: ({
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "valid";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            actualHash: {
                value: string;
                algorithm: "sha256";
            };
            status: "modified";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
            actualBytes: number;
        } | {
            format: "ttf" | "otf" | "woff" | "woff2";
            status: "missing";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        })[];
        directory: string;
        provenance: {
            familyId: string;
            provider: "api" | "official-site";
            sourceUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            familyName: string;
            styleIds: string[];
            downloadedAt: string;
            files: {
                format: "ttf" | "otf" | "woff" | "woff2";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }[];
        };
        warnings: string[];
    }[];
}>;
export declare const SearchFontsResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    families: z.ZodArray<z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>, "many">;
    total: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    families: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }[];
    total: number;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    families: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }[];
    total: number;
}>;
export declare const GetFontFamilyResultSchema: z.ZodEffects<z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    family: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        styles: {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }[];
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        styles: {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }[];
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>>;
    officialUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    family?: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        styles: {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }[];
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    } | undefined;
    officialUrl?: string | undefined;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    family?: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        styles: {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }[];
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    } | undefined;
    officialUrl?: string | undefined;
}>, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    family?: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        styles: {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }[];
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    } | undefined;
    officialUrl?: string | undefined;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    family?: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        styles: {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }[];
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        features?: string[] | undefined;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    } | undefined;
    officialUrl?: string | undefined;
}>;
export declare const RECOMMENDATION_SCORE_WEIGHTS: Readonly<{
    traitFit: 0.35;
    useCaseFit: 0.2;
    legibility: 0.15;
    scriptCoverage: 0.15;
    licenseFit: 0.1;
    evidenceCompleteness: 0.05;
}>;
export declare const LicensePreferenceSchema: z.ZodEnum<["any", "redistributable", "ofl-preferred", "local-use-allowed"]>;
export interface RecommendationScoreComponents {
    readonly traitFit: number;
    readonly useCaseFit: number;
    readonly legibility: number;
    readonly scriptCoverage: number;
    readonly licenseFit: number;
    readonly evidenceCompleteness: number;
}
export declare function roundRecommendationScoreTotal(scores: RecommendationScoreComponents): number;
export declare const RecommendationScoresSchema: z.ZodObject<{
    traitFit: z.ZodNumber;
    useCaseFit: z.ZodNumber;
    legibility: z.ZodNumber;
    scriptCoverage: z.ZodNumber;
    licenseFit: z.ZodNumber;
    evidenceCompleteness: z.ZodNumber;
    total: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    total: number;
    traitFit: number;
    useCaseFit: number;
    legibility: number;
    scriptCoverage: number;
    licenseFit: number;
    evidenceCompleteness: number;
}, {
    total: number;
    traitFit: number;
    useCaseFit: number;
    legibility: number;
    scriptCoverage: number;
    licenseFit: number;
    evidenceCompleteness: number;
}>;
export declare const EngineRecommendationScoresSchema: z.ZodEffects<z.ZodObject<{
    traitFit: z.ZodNumber;
    useCaseFit: z.ZodNumber;
    legibility: z.ZodNumber;
    scriptCoverage: z.ZodNumber;
    licenseFit: z.ZodNumber;
    evidenceCompleteness: z.ZodNumber;
    total: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    total: number;
    traitFit: number;
    useCaseFit: number;
    legibility: number;
    scriptCoverage: number;
    licenseFit: number;
    evidenceCompleteness: number;
}, {
    total: number;
    traitFit: number;
    useCaseFit: number;
    legibility: number;
    scriptCoverage: number;
    licenseFit: number;
    evidenceCompleteness: number;
}>, {
    total: number;
    traitFit: number;
    useCaseFit: number;
    legibility: number;
    scriptCoverage: number;
    licenseFit: number;
    evidenceCompleteness: number;
}, {
    total: number;
    traitFit: number;
    useCaseFit: number;
    legibility: number;
    scriptCoverage: number;
    licenseFit: number;
    evidenceCompleteness: number;
}>;
export declare const FontRecommendationSchema: z.ZodObject<{
    family: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    scores: z.ZodObject<{
        traitFit: z.ZodNumber;
        useCaseFit: z.ZodNumber;
        legibility: z.ZodNumber;
        scriptCoverage: z.ZodNumber;
        licenseFit: z.ZodNumber;
        evidenceCompleteness: z.ZodNumber;
        total: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    }, {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    }>;
    rationale: z.ZodArray<z.ZodString, "many">;
    risks: z.ZodArray<z.ZodString, "many">;
    packagingWarning: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    scores: {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    };
    rationale: string[];
    risks: string[];
    packagingWarning?: string | undefined;
}, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    scores: {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    };
    rationale: string[];
    risks: string[];
    packagingWarning?: string | undefined;
}>;
export declare const RecommendFontsResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    recommendations: z.ZodArray<z.ZodObject<{
        family: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        scores: z.ZodObject<{
            traitFit: z.ZodNumber;
            useCaseFit: z.ZodNumber;
            legibility: z.ZodNumber;
            scriptCoverage: z.ZodNumber;
            licenseFit: z.ZodNumber;
            evidenceCompleteness: z.ZodNumber;
            total: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        }, {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        }>;
        rationale: z.ZodArray<z.ZodString, "many">;
        risks: z.ZodArray<z.ZodString, "many">;
        packagingWarning: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning?: string | undefined;
    }, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning?: string | undefined;
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    recommendations: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning?: string | undefined;
    }[];
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    recommendations: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning?: string | undefined;
    }[];
}>;
export declare const EngineFontRecommendationSchema: z.ZodEffects<z.ZodObject<{
    family: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    scores: z.ZodEffects<z.ZodObject<{
        traitFit: z.ZodNumber;
        useCaseFit: z.ZodNumber;
        legibility: z.ZodNumber;
        scriptCoverage: z.ZodNumber;
        licenseFit: z.ZodNumber;
        evidenceCompleteness: z.ZodNumber;
        total: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    }, {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    }>, {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    }, {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    }>;
    rationale: z.ZodArray<z.ZodString, "many">;
    risks: z.ZodArray<z.ZodString, "many">;
    packagingWarning: z.ZodString;
}, "strict", z.ZodTypeAny, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    scores: {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    };
    rationale: string[];
    risks: string[];
    packagingWarning: string;
}, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    scores: {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    };
    rationale: string[];
    risks: string[];
    packagingWarning: string;
}>, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    scores: {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    };
    rationale: string[];
    risks: string[];
    packagingWarning: string;
}, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    scores: {
        total: number;
        traitFit: number;
        useCaseFit: number;
        legibility: number;
        scriptCoverage: number;
        licenseFit: number;
        evidenceCompleteness: number;
    };
    rationale: string[];
    risks: string[];
    packagingWarning: string;
}>;
export declare const EngineRecommendFontsResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    recommendations: z.ZodArray<z.ZodEffects<z.ZodObject<{
        family: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        scores: z.ZodEffects<z.ZodObject<{
            traitFit: z.ZodNumber;
            useCaseFit: z.ZodNumber;
            legibility: z.ZodNumber;
            scriptCoverage: z.ZodNumber;
            licenseFit: z.ZodNumber;
            evidenceCompleteness: z.ZodNumber;
            total: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        }, {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        }>, {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        }, {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        }>;
        rationale: z.ZodArray<z.ZodString, "many">;
        risks: z.ZodArray<z.ZodString, "many">;
        packagingWarning: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning: string;
    }, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning: string;
    }>, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning: string;
    }, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning: string;
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    recommendations: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning: string;
    }[];
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    recommendations: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        scores: {
            total: number;
            traitFit: number;
            useCaseFit: number;
            legibility: number;
            scriptCoverage: number;
            licenseFit: number;
            evidenceCompleteness: number;
        };
        rationale: string[];
        risks: string[];
        packagingWarning: string;
    }[];
}>;
export declare const SharedPairingCoverageSchema: z.ZodEffects<z.ZodObject<{
    scripts: z.ZodArray<z.ZodString, "many">;
    languages: z.ZodArray<z.ZodString, "many">;
    unresolvedFields: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    scripts: string[];
    languages: string[];
    unresolvedFields: string[];
}, {
    scripts: string[];
    languages: string[];
    unresolvedFields: string[];
}>, {
    scripts: string[];
    languages: string[];
    unresolvedFields: string[];
}, {
    scripts: string[];
    languages: string[];
    unresolvedFields: string[];
}>;
export declare const FontPairingSchema: z.ZodEffects<z.ZodObject<{
    primary: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    secondary: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    score: z.ZodNumber;
    hierarchyAdvice: z.ZodString;
    contrastRationale: z.ZodString;
    risks: z.ZodArray<z.ZodString, "many">;
    sharedCoverage: z.ZodOptional<z.ZodEffects<z.ZodObject<{
        scripts: z.ZodArray<z.ZodString, "many">;
        languages: z.ZodArray<z.ZodString, "many">;
        unresolvedFields: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }>, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }>>;
    packagingWarnings: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strict", z.ZodTypeAny, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage?: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    } | undefined;
    packagingWarnings?: string[] | undefined;
}, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage?: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    } | undefined;
    packagingWarnings?: string[] | undefined;
}>, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage?: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    } | undefined;
    packagingWarnings?: string[] | undefined;
}, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage?: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    } | undefined;
    packagingWarnings?: string[] | undefined;
}>;
export declare const RecommendPairingsResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    pairings: z.ZodArray<z.ZodEffects<z.ZodObject<{
        primary: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        secondary: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        score: z.ZodNumber;
        hierarchyAdvice: z.ZodString;
        contrastRationale: z.ZodString;
        risks: z.ZodArray<z.ZodString, "many">;
        sharedCoverage: z.ZodOptional<z.ZodEffects<z.ZodObject<{
            scripts: z.ZodArray<z.ZodString, "many">;
            languages: z.ZodArray<z.ZodString, "many">;
            unresolvedFields: z.ZodArray<z.ZodString, "many">;
        }, "strict", z.ZodTypeAny, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }>, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }>>;
        packagingWarnings: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage?: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        } | undefined;
        packagingWarnings?: string[] | undefined;
    }, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage?: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        } | undefined;
        packagingWarnings?: string[] | undefined;
    }>, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage?: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        } | undefined;
        packagingWarnings?: string[] | undefined;
    }, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage?: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        } | undefined;
        packagingWarnings?: string[] | undefined;
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    pairings: {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage?: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        } | undefined;
        packagingWarnings?: string[] | undefined;
    }[];
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    pairings: {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage?: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        } | undefined;
        packagingWarnings?: string[] | undefined;
    }[];
}>;
export declare const EngineFontPairingSchema: z.ZodEffects<z.ZodObject<{
    primary: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    secondary: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    score: z.ZodNumber;
    hierarchyAdvice: z.ZodString;
    contrastRationale: z.ZodString;
    risks: z.ZodArray<z.ZodString, "many">;
} & {
    sharedCoverage: z.ZodEffects<z.ZodObject<{
        scripts: z.ZodArray<z.ZodString, "many">;
        languages: z.ZodArray<z.ZodString, "many">;
        unresolvedFields: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }>, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }, {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    }>;
    packagingWarnings: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    };
    packagingWarnings: string[];
}, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    };
    packagingWarnings: string[];
}>, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    };
    packagingWarnings: string[];
}, {
    risks: string[];
    primary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    secondary: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    score: number;
    hierarchyAdvice: string;
    contrastRationale: string;
    sharedCoverage: {
        scripts: string[];
        languages: string[];
        unresolvedFields: string[];
    };
    packagingWarnings: string[];
}>;
export declare const EngineRecommendPairingsResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    pairings: z.ZodArray<z.ZodEffects<z.ZodObject<{
        primary: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        secondary: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        score: z.ZodNumber;
        hierarchyAdvice: z.ZodString;
        contrastRationale: z.ZodString;
        risks: z.ZodArray<z.ZodString, "many">;
    } & {
        sharedCoverage: z.ZodEffects<z.ZodObject<{
            scripts: z.ZodArray<z.ZodString, "many">;
            languages: z.ZodArray<z.ZodString, "many">;
            unresolvedFields: z.ZodArray<z.ZodString, "many">;
        }, "strict", z.ZodTypeAny, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }>, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }, {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        }>;
        packagingWarnings: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        };
        packagingWarnings: string[];
    }, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        };
        packagingWarnings: string[];
    }>, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        };
        packagingWarnings: string[];
    }, {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        };
        packagingWarnings: string[];
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    pairings: {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        };
        packagingWarnings: string[];
    }[];
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    pairings: {
        risks: string[];
        primary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        secondary: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        score: number;
        hierarchyAdvice: string;
        contrastRationale: string;
        sharedCoverage: {
            scripts: string[];
            languages: string[];
            unresolvedFields: string[];
        };
        packagingWarnings: string[];
    }[];
}>;
export declare const NormalizedComparisonAttributesSchema: z.ZodEffects<z.ZodObject<{
    classification: z.ZodNullable<z.ZodString>;
    weightRange: z.ZodNullable<z.ZodEffects<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, [number, number], [number, number]>>;
    styleCount: z.ZodNumber;
    scripts: z.ZodArray<z.ZodString, "many">;
    languages: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    classification: string | null;
    scripts: string[];
    languages: string[];
    styleCount: number;
    weightRange: [number, number] | null;
}, {
    classification: string | null;
    scripts: string[];
    languages: string[];
    styleCount: number;
    weightRange: [number, number] | null;
}>, {
    classification: string | null;
    scripts: string[];
    languages: string[];
    styleCount: number;
    weightRange: [number, number] | null;
}, {
    classification: string | null;
    scripts: string[];
    languages: string[];
    styleCount: number;
    weightRange: [number, number] | null;
}>;
export declare const FontComparisonSchema: z.ZodObject<{
    family: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    suitabilityScore: z.ZodNumber;
    strengths: z.ZodArray<z.ZodString, "many">;
    risks: z.ZodArray<z.ZodString, "many">;
    unresolvedFields: z.ZodArray<z.ZodString, "many">;
    normalizedAttributes: z.ZodOptional<z.ZodEffects<z.ZodObject<{
        classification: z.ZodNullable<z.ZodString>;
        weightRange: z.ZodNullable<z.ZodEffects<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, [number, number], [number, number]>>;
        styleCount: z.ZodNumber;
        scripts: z.ZodArray<z.ZodString, "many">;
        languages: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }>, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }>>;
    licensingDifference: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    risks: string[];
    unresolvedFields: string[];
    suitabilityScore: number;
    strengths: string[];
    normalizedAttributes?: {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    } | undefined;
    licensingDifference?: string | undefined;
}, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    risks: string[];
    unresolvedFields: string[];
    suitabilityScore: number;
    strengths: string[];
    normalizedAttributes?: {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    } | undefined;
    licensingDifference?: string | undefined;
}>;
export declare const CompareFontsResultSchema: z.ZodEffects<z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    comparisons: z.ZodArray<z.ZodObject<{
        family: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        suitabilityScore: z.ZodNumber;
        strengths: z.ZodArray<z.ZodString, "many">;
        risks: z.ZodArray<z.ZodString, "many">;
        unresolvedFields: z.ZodArray<z.ZodString, "many">;
        normalizedAttributes: z.ZodOptional<z.ZodEffects<z.ZodObject<{
            classification: z.ZodNullable<z.ZodString>;
            weightRange: z.ZodNullable<z.ZodEffects<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, [number, number], [number, number]>>;
            styleCount: z.ZodNumber;
            scripts: z.ZodArray<z.ZodString, "many">;
            languages: z.ZodArray<z.ZodString, "many">;
        }, "strict", z.ZodTypeAny, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }>, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }>>;
        licensingDifference: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes?: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        } | undefined;
        licensingDifference?: string | undefined;
    }, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes?: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        } | undefined;
        licensingDifference?: string | undefined;
    }>, "many">;
    intendedWordmark: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes?: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        } | undefined;
        licensingDifference?: string | undefined;
    }[];
    intendedWordmark?: string | undefined;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes?: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        } | undefined;
        licensingDifference?: string | undefined;
    }[];
    intendedWordmark?: string | undefined;
}>, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes?: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        } | undefined;
        licensingDifference?: string | undefined;
    }[];
    intendedWordmark?: string | undefined;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes?: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        } | undefined;
        licensingDifference?: string | undefined;
    }[];
    intendedWordmark?: string | undefined;
}>;
export declare const EngineFontComparisonSchema: z.ZodObject<{
    family: z.ZodObject<Pick<{
        id: z.ZodString;
        name: z.ZodString;
        styles: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            weight: z.ZodOptional<z.ZodNumber>;
            width: z.ZodOptional<z.ZodNumber>;
            slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
            variable: z.ZodOptional<z.ZodBoolean>;
            axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strict", z.ZodTypeAny, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }, {
            name: string;
            id: string;
            weight?: number | undefined;
            width?: number | undefined;
            slant?: "normal" | "italic" | "oblique" | undefined;
            variable?: boolean | undefined;
            axes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
            features?: string[] | undefined;
            specimenUrl?: string | undefined;
            downloadUrl?: string | undefined;
        }>, "many">;
        familyUrl: z.ZodEffects<z.ZodString, string, string>;
        specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        classification: z.ZodOptional<z.ZodString>;
        foundry: z.ZodOptional<z.ZodString>;
        weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
            tag: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            min: z.ZodNumber;
            default: z.ZodNumber;
            max: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }, {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }>, "many">>;
        scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        provider: z.ZodEnum<["api", "official-site"]>;
        retrievedAt: z.ZodString;
    }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
        styleCount: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    }>;
    suitabilityScore: z.ZodNumber;
    strengths: z.ZodArray<z.ZodString, "many">;
    risks: z.ZodArray<z.ZodString, "many">;
    unresolvedFields: z.ZodArray<z.ZodString, "many">;
    normalizedAttributes: z.ZodEffects<z.ZodObject<{
        classification: z.ZodNullable<z.ZodString>;
        weightRange: z.ZodNullable<z.ZodEffects<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, [number, number], [number, number]>>;
        styleCount: z.ZodNumber;
        scripts: z.ZodArray<z.ZodString, "many">;
        languages: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }>, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }, {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    }>;
    licensingDifference: z.ZodString;
}, "strict", z.ZodTypeAny, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    risks: string[];
    unresolvedFields: string[];
    suitabilityScore: number;
    strengths: string[];
    normalizedAttributes: {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    };
    licensingDifference: string;
}, {
    family: {
        provider: "api" | "official-site";
        retrievedAt: string;
        name: string;
        id: string;
        familyUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        styleCount: number;
        specimenUrl?: string | undefined;
        classification?: string | undefined;
        foundry?: string | undefined;
        weights?: number[] | undefined;
        widths?: number[] | undefined;
        variableAxes?: {
            tag: string;
            min: number;
            default: number;
            max: number;
            name?: string | undefined;
        }[] | undefined;
        scripts?: string[] | undefined;
        languages?: string[] | undefined;
    };
    risks: string[];
    unresolvedFields: string[];
    suitabilityScore: number;
    strengths: string[];
    normalizedAttributes: {
        classification: string | null;
        scripts: string[];
        languages: string[];
        styleCount: number;
        weightRange: [number, number] | null;
    };
    licensingDifference: string;
}>;
export declare const EngineCompareFontsResultSchema: z.ZodEffects<z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    comparisons: z.ZodArray<z.ZodObject<{
        family: z.ZodObject<Pick<{
            id: z.ZodString;
            name: z.ZodString;
            styles: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                weight: z.ZodOptional<z.ZodNumber>;
                width: z.ZodOptional<z.ZodNumber>;
                slant: z.ZodOptional<z.ZodEnum<["normal", "italic", "oblique"]>>;
                variable: z.ZodOptional<z.ZodBoolean>;
                axes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                    tag: z.ZodString;
                    name: z.ZodOptional<z.ZodString>;
                    min: z.ZodNumber;
                    default: z.ZodNumber;
                    max: z.ZodNumber;
                }, "strict", z.ZodTypeAny, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }, {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }>, "many">>;
                formats: z.ZodOptional<z.ZodArray<z.ZodEnum<["ttf", "otf", "woff", "woff2"]>, "many">>;
                features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
                downloadUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            }, "strict", z.ZodTypeAny, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }, {
                name: string;
                id: string;
                weight?: number | undefined;
                width?: number | undefined;
                slant?: "normal" | "italic" | "oblique" | undefined;
                variable?: boolean | undefined;
                axes?: {
                    tag: string;
                    min: number;
                    default: number;
                    max: number;
                    name?: string | undefined;
                }[] | undefined;
                formats?: ("ttf" | "otf" | "woff" | "woff2")[] | undefined;
                features?: string[] | undefined;
                specimenUrl?: string | undefined;
                downloadUrl?: string | undefined;
            }>, "many">;
            familyUrl: z.ZodEffects<z.ZodString, string, string>;
            specimenUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            classification: z.ZodOptional<z.ZodString>;
            foundry: z.ZodOptional<z.ZodString>;
            weights: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            widths: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            variableAxes: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodObject<{
                tag: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                min: z.ZodNumber;
                default: z.ZodNumber;
                max: z.ZodNumber;
            }, "strict", z.ZodTypeAny, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }, {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }>, "many">>;
            scripts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            features: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            license: z.ZodEffects<z.ZodObject<{
                class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                ambiguous: z.ZodBoolean;
                redistributable: z.ZodOptional<z.ZodBoolean>;
                evidenceText: z.ZodOptional<z.ZodString>;
                retrievedAt: z.ZodOptional<z.ZodString>;
            }, "strict", z.ZodTypeAny, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }, {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            }>;
            provider: z.ZodEnum<["api", "official-site"]>;
            retrievedAt: z.ZodString;
        }, "provider" | "retrievedAt" | "name" | "id" | "specimenUrl" | "familyUrl" | "classification" | "foundry" | "weights" | "widths" | "variableAxes" | "scripts" | "languages" | "license"> & {
            styleCount: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }, {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        }>;
        suitabilityScore: z.ZodNumber;
        strengths: z.ZodArray<z.ZodString, "many">;
        risks: z.ZodArray<z.ZodString, "many">;
        unresolvedFields: z.ZodArray<z.ZodString, "many">;
        normalizedAttributes: z.ZodEffects<z.ZodObject<{
            classification: z.ZodNullable<z.ZodString>;
            weightRange: z.ZodNullable<z.ZodEffects<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>, [number, number], [number, number]>>;
            styleCount: z.ZodNumber;
            scripts: z.ZodArray<z.ZodString, "many">;
            languages: z.ZodArray<z.ZodString, "many">;
        }, "strict", z.ZodTypeAny, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }>, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }, {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        }>;
        licensingDifference: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        };
        licensingDifference: string;
    }, {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        };
        licensingDifference: string;
    }>, "many">;
    intendedWordmark: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        };
        licensingDifference: string;
    }[];
    intendedWordmark?: string | undefined;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        };
        licensingDifference: string;
    }[];
    intendedWordmark?: string | undefined;
}>, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        };
        licensingDifference: string;
    }[];
    intendedWordmark?: string | undefined;
}, {
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    comparisons: {
        family: {
            provider: "api" | "official-site";
            retrievedAt: string;
            name: string;
            id: string;
            familyUrl: string;
            license: {
                class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                sourceUrl: string;
                ambiguous: boolean;
                redistributable?: boolean | undefined;
                evidenceText?: string | undefined;
                retrievedAt?: string | undefined;
            };
            styleCount: number;
            specimenUrl?: string | undefined;
            classification?: string | undefined;
            foundry?: string | undefined;
            weights?: number[] | undefined;
            widths?: number[] | undefined;
            variableAxes?: {
                tag: string;
                min: number;
                default: number;
                max: number;
                name?: string | undefined;
            }[] | undefined;
            scripts?: string[] | undefined;
            languages?: string[] | undefined;
        };
        risks: string[];
        unresolvedFields: string[];
        suitabilityScore: number;
        strengths: string[];
        normalizedAttributes: {
            classification: string | null;
            scripts: string[];
            languages: string[];
            styleCount: number;
            weightRange: [number, number] | null;
        };
        licensingDifference: string;
    }[];
    intendedWordmark?: string | undefined;
}>;
export declare const GetFontLicenseResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    familyId: z.ZodString;
    familyName: z.ZodString;
    license: z.ZodEffects<z.ZodObject<{
        class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
        sourceUrl: z.ZodEffects<z.ZodString, string, string>;
        ambiguous: z.ZodBoolean;
        redistributable: z.ZodOptional<z.ZodBoolean>;
        evidenceText: z.ZodOptional<z.ZodString>;
        retrievedAt: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }, {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    }>;
    permittedWorkflowSummary: z.ZodString;
    redistributionWarning: z.ZodString;
}, "strict", z.ZodTypeAny, {
    familyId: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    familyName: string;
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    permittedWorkflowSummary: string;
    redistributionWarning: string;
}, {
    familyId: string;
    license: {
        class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
        sourceUrl: string;
        ambiguous: boolean;
        redistributable?: boolean | undefined;
        evidenceText?: string | undefined;
        retrievedAt?: string | undefined;
    };
    familyName: string;
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    permittedWorkflowSummary: string;
    redistributionWarning: string;
}>;
export declare const EmbedCodeSchema: z.ZodObject<{
    html: z.ZodOptional<z.ZodString>;
    css: z.ZodOptional<z.ZodString>;
    setupUrl: z.ZodEffects<z.ZodString, string, string>;
    availabilityWarning: z.ZodString;
}, "strict", z.ZodTypeAny, {
    setupUrl: string;
    availabilityWarning: string;
    html?: string | undefined;
    css?: string | undefined;
}, {
    setupUrl: string;
    availabilityWarning: string;
    html?: string | undefined;
    css?: string | undefined;
}>;
export declare const GetEmbedCodeResultSchema: z.ZodObject<{
    warnings: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["FAMILY_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "PROVIDER_DISAGREEMENT", "INCOMPLETE_EVIDENCE"]>;
        message: z.ZodString;
        provider: z.ZodEnum<["api", "official-site"]>;
        sourceUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        missingFields: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strict", z.ZodTypeAny, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }, {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }>, "many">;
    familyId: z.ZodString;
    embed: z.ZodObject<{
        html: z.ZodOptional<z.ZodString>;
        css: z.ZodOptional<z.ZodString>;
        setupUrl: z.ZodEffects<z.ZodString, string, string>;
        availabilityWarning: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        setupUrl: string;
        availabilityWarning: string;
        html?: string | undefined;
        css?: string | undefined;
    }, {
        setupUrl: string;
        availabilityWarning: string;
        html?: string | undefined;
        css?: string | undefined;
    }>;
}, "strict", z.ZodTypeAny, {
    familyId: string;
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    embed: {
        setupUrl: string;
        availabilityWarning: string;
        html?: string | undefined;
        css?: string | undefined;
    };
}, {
    familyId: string;
    warnings: {
        provider: "api" | "official-site";
        code: "FAMILY_NOT_FOUND" | "PROVIDER_UNAVAILABLE" | "PROVIDER_SCHEMA_CHANGED" | "PROVIDER_DISAGREEMENT" | "INCOMPLETE_EVIDENCE";
        message: string;
        sourceUrl?: string | undefined;
        missingFields?: string[] | undefined;
    }[];
    embed: {
        setupUrl: string;
        availabilityWarning: string;
        html?: string | undefined;
        css?: string | undefined;
    };
}>;
export declare const RenderSettingsSchema: z.ZodObject<{
    text: z.ZodString;
    width: z.ZodNumber;
    height: z.ZodNumber;
    foreground: z.ZodString;
    background: z.ZodString;
    tracking: z.ZodOptional<z.ZodNumber>;
}, "strict", z.ZodTypeAny, {
    width: number;
    text: string;
    height: number;
    foreground: string;
    background: string;
    tracking?: number | undefined;
}, {
    width: number;
    text: string;
    height: number;
    foreground: string;
    background: string;
    tracking?: number | undefined;
}>;
export declare const RenderSpecimenResultSchema: z.ZodObject<{
    familyId: z.ZodString;
    styleId: z.ZodString;
    pngPath: z.ZodEffects<z.ZodString, string, string>;
    svgPath: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    fontHash: z.ZodObject<{
        algorithm: z.ZodLiteral<"sha256">;
        value: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        value: string;
        algorithm: "sha256";
    }, {
        value: string;
        algorithm: "sha256";
    }>;
    settings: z.ZodObject<{
        text: z.ZodString;
        width: z.ZodNumber;
        height: z.ZodNumber;
        foreground: z.ZodString;
        background: z.ZodString;
        tracking: z.ZodOptional<z.ZodNumber>;
    }, "strict", z.ZodTypeAny, {
        width: number;
        text: string;
        height: number;
        foreground: string;
        background: string;
        tracking?: number | undefined;
    }, {
        width: number;
        text: string;
        height: number;
        foreground: string;
        background: string;
        tracking?: number | undefined;
    }>;
    warnings: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    familyId: string;
    styleId: string;
    warnings: string[];
    pngPath: string;
    fontHash: {
        value: string;
        algorithm: "sha256";
    };
    settings: {
        width: number;
        text: string;
        height: number;
        foreground: string;
        background: string;
        tracking?: number | undefined;
    };
    svgPath?: string | undefined;
}, {
    familyId: string;
    styleId: string;
    warnings: string[];
    pngPath: string;
    fontHash: {
        value: string;
        algorithm: "sha256";
    };
    settings: {
        width: number;
        text: string;
        height: number;
        foreground: string;
        background: string;
        tracking?: number | undefined;
    };
    svgPath?: string | undefined;
}>;
export declare const DownloadFontResultSchema: z.ZodEffects<z.ZodObject<{
    destination: z.ZodEffects<z.ZodString, string, string>;
    files: z.ZodArray<z.ZodObject<{
        relativePath: z.ZodEffects<z.ZodString, string, string>;
        format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
        bytes: z.ZodNumber;
        hash: z.ZodObject<{
            algorithm: z.ZodLiteral<"sha256">;
            value: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            value: string;
            algorithm: "sha256";
        }, {
            value: string;
            algorithm: "sha256";
        }>;
    }, "strict", z.ZodTypeAny, {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }, {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }>, "many">;
    provenance: z.ZodObject<{
        familyId: z.ZodString;
        familyName: z.ZodString;
        styleIds: z.ZodArray<z.ZodString, "many">;
        sourceUrl: z.ZodEffects<z.ZodString, string, string>;
        provider: z.ZodEnum<["api", "official-site"]>;
        downloadedAt: z.ZodString;
        license: z.ZodEffects<z.ZodObject<{
            class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
            sourceUrl: z.ZodEffects<z.ZodString, string, string>;
            ambiguous: z.ZodBoolean;
            redistributable: z.ZodOptional<z.ZodBoolean>;
            evidenceText: z.ZodOptional<z.ZodString>;
            retrievedAt: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }, {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        }>;
        files: z.ZodArray<z.ZodObject<{
            relativePath: z.ZodEffects<z.ZodString, string, string>;
            format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
            bytes: z.ZodNumber;
            hash: z.ZodObject<{
                algorithm: z.ZodLiteral<"sha256">;
                value: z.ZodString;
            }, "strict", z.ZodTypeAny, {
                value: string;
                algorithm: "sha256";
            }, {
                value: string;
                algorithm: "sha256";
            }>;
        }, "strict", z.ZodTypeAny, {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }, {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    }, {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    }>;
    redistributable: z.ZodBoolean;
    alreadyPresent: z.ZodBoolean;
    warnings: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    redistributable: boolean;
    files: {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }[];
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
    destination: string;
    alreadyPresent: boolean;
}, {
    redistributable: boolean;
    files: {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }[];
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
    destination: string;
    alreadyPresent: boolean;
}>, {
    redistributable: boolean;
    files: {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }[];
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
    destination: string;
    alreadyPresent: boolean;
}, {
    redistributable: boolean;
    files: {
        format: "ttf" | "otf" | "woff" | "woff2";
        relativePath: string;
        bytes: number;
        hash: {
            value: string;
            algorithm: "sha256";
        };
    }[];
    provenance: {
        familyId: string;
        provider: "api" | "official-site";
        sourceUrl: string;
        license: {
            class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
            sourceUrl: string;
            ambiguous: boolean;
            redistributable?: boolean | undefined;
            evidenceText?: string | undefined;
            retrievedAt?: string | undefined;
        };
        familyName: string;
        styleIds: string[];
        downloadedAt: string;
        files: {
            format: "ttf" | "otf" | "woff" | "woff2";
            relativePath: string;
            bytes: number;
            hash: {
                value: string;
                algorithm: "sha256";
            };
        }[];
    };
    warnings: string[];
    destination: string;
    alreadyPresent: boolean;
}>;
export declare const ListDownloadedFontsResultSchema: z.ZodObject<{
    inventory: z.ZodObject<{
        projectRoot: z.ZodEffects<z.ZodString, string, string>;
        scannedAt: z.ZodString;
        families: z.ZodArray<z.ZodEffects<z.ZodObject<{
            directory: z.ZodEffects<z.ZodString, string, string>;
            provenance: z.ZodObject<{
                familyId: z.ZodString;
                familyName: z.ZodString;
                styleIds: z.ZodArray<z.ZodString, "many">;
                sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                provider: z.ZodEnum<["api", "official-site"]>;
                downloadedAt: z.ZodString;
                license: z.ZodEffects<z.ZodObject<{
                    class: z.ZodEnum<["OFL", "ITF_FFL", "AMBIGUOUS"]>;
                    sourceUrl: z.ZodEffects<z.ZodString, string, string>;
                    ambiguous: z.ZodBoolean;
                    redistributable: z.ZodOptional<z.ZodBoolean>;
                    evidenceText: z.ZodOptional<z.ZodString>;
                    retrievedAt: z.ZodOptional<z.ZodString>;
                }, "strict", z.ZodTypeAny, {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                }, {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                }>, {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                }, {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                }>;
                files: z.ZodArray<z.ZodObject<{
                    relativePath: z.ZodEffects<z.ZodString, string, string>;
                    format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
                    bytes: z.ZodNumber;
                    hash: z.ZodObject<{
                        algorithm: z.ZodLiteral<"sha256">;
                        value: z.ZodString;
                    }, "strict", z.ZodTypeAny, {
                        value: string;
                        algorithm: "sha256";
                    }, {
                        value: string;
                        algorithm: "sha256";
                    }>;
                }, "strict", z.ZodTypeAny, {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }, {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }>, "many">;
            }, "strict", z.ZodTypeAny, {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            }, {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            }>;
            files: z.ZodArray<z.ZodEffects<z.ZodDiscriminatedUnion<"status", [z.ZodObject<{
                relativePath: z.ZodEffects<z.ZodString, string, string>;
                format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
                bytes: z.ZodNumber;
                hash: z.ZodObject<{
                    algorithm: z.ZodLiteral<"sha256">;
                    value: z.ZodString;
                }, "strict", z.ZodTypeAny, {
                    value: string;
                    algorithm: "sha256";
                }, {
                    value: string;
                    algorithm: "sha256";
                }>;
            } & {
                status: z.ZodLiteral<"valid">;
                actualBytes: z.ZodNumber;
                actualHash: z.ZodObject<{
                    algorithm: z.ZodLiteral<"sha256">;
                    value: z.ZodString;
                }, "strict", z.ZodTypeAny, {
                    value: string;
                    algorithm: "sha256";
                }, {
                    value: string;
                    algorithm: "sha256";
                }>;
            }, "strict", z.ZodTypeAny, {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            }, {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            }>, z.ZodObject<{
                relativePath: z.ZodEffects<z.ZodString, string, string>;
                format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
                bytes: z.ZodNumber;
                hash: z.ZodObject<{
                    algorithm: z.ZodLiteral<"sha256">;
                    value: z.ZodString;
                }, "strict", z.ZodTypeAny, {
                    value: string;
                    algorithm: "sha256";
                }, {
                    value: string;
                    algorithm: "sha256";
                }>;
            } & {
                status: z.ZodLiteral<"modified">;
                actualBytes: z.ZodNumber;
                actualHash: z.ZodObject<{
                    algorithm: z.ZodLiteral<"sha256">;
                    value: z.ZodString;
                }, "strict", z.ZodTypeAny, {
                    value: string;
                    algorithm: "sha256";
                }, {
                    value: string;
                    algorithm: "sha256";
                }>;
            }, "strict", z.ZodTypeAny, {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            }, {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            }>, z.ZodObject<{
                relativePath: z.ZodEffects<z.ZodString, string, string>;
                format: z.ZodEnum<["ttf", "otf", "woff", "woff2"]>;
                bytes: z.ZodNumber;
                hash: z.ZodObject<{
                    algorithm: z.ZodLiteral<"sha256">;
                    value: z.ZodString;
                }, "strict", z.ZodTypeAny, {
                    value: string;
                    algorithm: "sha256";
                }, {
                    value: string;
                    algorithm: "sha256";
                }>;
            } & {
                status: z.ZodLiteral<"missing">;
            }, "strict", z.ZodTypeAny, {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }, {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }>]>, {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }, {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            }>, "many">;
            warnings: z.ZodArray<z.ZodString, "many">;
        }, "strict", z.ZodTypeAny, {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }, {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }>, {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }, {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        projectRoot: string;
        scannedAt: string;
        families: {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }[];
    }, {
        projectRoot: string;
        scannedAt: string;
        families: {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }[];
    }>;
    warnings: z.ZodArray<z.ZodString, "many">;
}, "strict", z.ZodTypeAny, {
    warnings: string[];
    inventory: {
        projectRoot: string;
        scannedAt: string;
        families: {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }[];
    };
}, {
    warnings: string[];
    inventory: {
        projectRoot: string;
        scannedAt: string;
        families: {
            files: ({
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "valid";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                actualHash: {
                    value: string;
                    algorithm: "sha256";
                };
                status: "modified";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
                actualBytes: number;
            } | {
                format: "ttf" | "otf" | "woff" | "woff2";
                status: "missing";
                relativePath: string;
                bytes: number;
                hash: {
                    value: string;
                    algorithm: "sha256";
                };
            })[];
            directory: string;
            provenance: {
                familyId: string;
                provider: "api" | "official-site";
                sourceUrl: string;
                license: {
                    class: "OFL" | "ITF_FFL" | "AMBIGUOUS";
                    sourceUrl: string;
                    ambiguous: boolean;
                    redistributable?: boolean | undefined;
                    evidenceText?: string | undefined;
                    retrievedAt?: string | undefined;
                };
                familyName: string;
                styleIds: string[];
                downloadedAt: string;
                files: {
                    format: "ttf" | "otf" | "woff" | "woff2";
                    relativePath: string;
                    bytes: number;
                    hash: {
                        value: string;
                        algorithm: "sha256";
                    };
                }[];
            };
            warnings: string[];
        }[];
    };
}>;
export type Provider = z.infer<typeof ProviderSchema>;
export type LicenseClass = z.infer<typeof LicenseClassSchema>;
export type LicenseEvidence = z.infer<typeof LicenseEvidenceSchema>;
export type FontFormat = z.infer<typeof FontFormatSchema>;
export type VariableAxis = z.infer<typeof VariableAxisSchema>;
export type FontStyle = z.infer<typeof FontStyleSchema>;
export type FontFamily = z.infer<typeof FontFamilySchema>;
export type FontSummary = z.infer<typeof FontSummarySchema>;
export type ProviderWarning = z.infer<typeof ProviderWarningSchema>;
export type FileHash = z.infer<typeof FileHashSchema>;
export type DownloadedFile = z.infer<typeof DownloadedFileSchema>;
export type DownloadProvenance = z.infer<typeof DownloadProvenanceSchema>;
export type LocalInventoryFile = z.infer<typeof LocalInventoryFileSchema>;
export type LocalFontInventoryEntry = z.infer<typeof LocalFontInventoryEntrySchema>;
export type LocalFontInventory = z.infer<typeof LocalFontInventorySchema>;
export type SearchFontsResult = z.infer<typeof SearchFontsResultSchema>;
export type GetFontFamilyResult = z.infer<typeof GetFontFamilyResultSchema>;
export type RecommendationScores = z.infer<typeof RecommendationScoresSchema>;
export type EngineRecommendationScores = z.infer<typeof EngineRecommendationScoresSchema>;
export type LicensePreference = z.infer<typeof LicensePreferenceSchema>;
export type FontRecommendation = z.infer<typeof FontRecommendationSchema>;
export type EngineFontRecommendation = z.infer<typeof EngineFontRecommendationSchema>;
export type EngineRecommendFontsResult = z.infer<typeof EngineRecommendFontsResultSchema>;
export type RecommendFontsResult = z.infer<typeof RecommendFontsResultSchema>;
export type FontPairing = z.infer<typeof FontPairingSchema>;
export type EngineFontPairing = z.infer<typeof EngineFontPairingSchema>;
export type EngineRecommendPairingsResult = z.infer<typeof EngineRecommendPairingsResultSchema>;
export type SharedPairingCoverage = z.infer<typeof SharedPairingCoverageSchema>;
export type RecommendPairingsResult = z.infer<typeof RecommendPairingsResultSchema>;
export type FontComparison = z.infer<typeof FontComparisonSchema>;
export type EngineFontComparison = z.infer<typeof EngineFontComparisonSchema>;
export type EngineCompareFontsResult = z.infer<typeof EngineCompareFontsResultSchema>;
export type NormalizedComparisonAttributes = z.infer<typeof NormalizedComparisonAttributesSchema>;
export type CompareFontsResult = z.infer<typeof CompareFontsResultSchema>;
export type GetFontLicenseResult = z.infer<typeof GetFontLicenseResultSchema>;
export type EmbedCode = z.infer<typeof EmbedCodeSchema>;
export type GetEmbedCodeResult = z.infer<typeof GetEmbedCodeResultSchema>;
export type RenderSettings = z.infer<typeof RenderSettingsSchema>;
export type RenderSpecimenResult = z.infer<typeof RenderSpecimenResultSchema>;
export type DownloadFontResult = z.infer<typeof DownloadFontResultSchema>;
export type ListDownloadedFontsResult = z.infer<typeof ListDownloadedFontsResultSchema>;
//# sourceMappingURL=schemas.d.ts.map