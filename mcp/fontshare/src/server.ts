import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { CatalogueService } from "./catalogue.js";
import { FontshareError } from "./errors.js";
import {
  FontFamilySchema,
  type FontFamily,
  type FontSummary,
} from "./schemas.js";
import {
  compareFamilies,
  rankCandidates,
  recommendPairings,
  type RecommendationBrief,
} from "./recommendations/score.js";
import {
  downloadFont,
  type DownloadFontDependencies,
} from "./downloads/download.js";
import {
  listDownloadedFonts,
  type ListDownloadedFontsDependencies,
} from "./downloads/inventory.js";
import {
  renderSpecimen,
  type RenderSpecimenDependencies,
} from "./rendering/specimen.js";

const briefSchema = z
  .object({
    traits: z.array(z.string()).optional(),
    desiredTraits: z.array(z.string()).optional(),
    excludedTraits: z.array(z.string()).optional(),
    useCases: z.array(z.string()).optional(),
    requiredScripts: z.array(z.string()).optional(),
    requiredLanguages: z.array(z.string()).optional(),
    licensePreference: z
      .enum(["any", "redistributable", "ofl-preferred", "local-use-allowed"])
      .optional(),
  })
  .strict();

const familyInput = z.unknown().transform((value, context) => {
  const result = FontFamilySchema.safeParse(value);
  if (!result.success) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "A valid normalized Fontshare family is required.",
    });
    return z.NEVER;
  }
  return result.data;
});

export type FontshareServerDependencies = Readonly<{
  catalogue: CatalogueService;
  download: DownloadFontDependencies;
  inventory: ListDownloadedFontsDependencies;
  render?: RenderSpecimenDependencies;
}>;

function structured(value: unknown) {
  const object =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : { value };
  return {
    content: [{ type: "text" as const, text: JSON.stringify(object) }],
    structuredContent: object,
  };
}

function failure(error: unknown) {
  const payload =
    error instanceof FontshareError
      ? error.toJSON()
      : {
          code: "INTERNAL_ERROR",
          message: "The Fontshare tool could not complete safely.",
        };
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
    structuredContent: payload,
    isError: true,
  };
}

function withErrors<TInput>(
  handler: (input: TInput) => Promise<unknown> | unknown,
): (input: TInput) => Promise<ReturnType<typeof structured> | ReturnType<typeof failure>> {
  return async (input) => {
    try {
      return structured(await handler(input));
    } catch (error) {
      return failure(error);
    }
  };
}

function summaryFromFamily(family: FontFamily): FontSummary {
  return {
    id: family.id,
    name: family.name,
    styleCount: family.styles.length,
    familyUrl: family.familyUrl,
    license: family.license,
    provider: family.provider,
    retrievedAt: family.retrievedAt,
    ...(family.classification === undefined
      ? {}
      : { classification: family.classification }),
    ...(family.foundry === undefined ? {} : { foundry: family.foundry }),
    ...(family.weights === undefined ? {} : { weights: family.weights }),
    ...(family.widths === undefined ? {} : { widths: family.widths }),
    ...(family.variableAxes === undefined
      ? {}
      : { variableAxes: family.variableAxes }),
    ...(family.scripts === undefined ? {} : { scripts: family.scripts }),
    ...(family.languages === undefined
      ? {}
      : { languages: family.languages }),
  };
}

function recommendationBrief(
  value: z.infer<typeof briefSchema>,
): RecommendationBrief {
  return {
    ...(value.traits === undefined ? {} : { traits: value.traits }),
    ...(value.desiredTraits === undefined
      ? {}
      : { desiredTraits: value.desiredTraits }),
    ...(value.excludedTraits === undefined
      ? {}
      : { excludedTraits: value.excludedTraits }),
    ...(value.useCases === undefined ? {} : { useCases: value.useCases }),
    ...(value.requiredScripts === undefined
      ? {}
      : { requiredScripts: value.requiredScripts }),
    ...(value.requiredLanguages === undefined
      ? {}
      : { requiredLanguages: value.requiredLanguages }),
    ...(value.licensePreference === undefined
      ? {}
      : { licensePreference: value.licensePreference }),
  };
}

export function createFontshareServer(
  dependencies: FontshareServerDependencies,
): McpServer {
  const server = new McpServer({
    name: "fontshare-logo-builder",
    version: "0.2.0",
  });

  server.registerTool(
    "search_fonts",
    {
      description: "Search the bounded live Fontshare catalogue.",
      inputSchema: z
        .object({
          query: z.string().min(1).max(200),
          limit: z.number().int().min(1).max(100).optional(),
        })
        .strict(),
    },
    withErrors(({ query, limit }) =>
      dependencies.catalogue.search(
        query,
        limit === undefined ? {} : { limit },
      ),
    ),
  );

  server.registerTool(
    "get_font_family",
    {
      description: "Get normalized Fontshare family evidence.",
      inputSchema: z.object({ familySlug: z.string().min(1).max(200) }).strict(),
    },
    withErrors(({ familySlug }) => dependencies.catalogue.getFamily(familySlug)),
  );

  server.registerTool(
    "recommend_fonts",
    {
      description: "Rank Fontshare families against an explicit brand brief.",
      inputSchema: z
        .object({
          query: z.string().min(1).max(200),
          limit: z.number().int().min(1).max(50).default(10),
          brief: briefSchema.default({}),
        })
        .strict(),
    },
    withErrors(async ({ query, limit, brief }) => {
      const search = await dependencies.catalogue.search(query, {
        limit: Math.max(limit, 20),
      });
      return {
        recommendations: rankCandidates(
          search.families,
          recommendationBrief(brief),
        ).slice(0, limit),
        warnings: search.warnings,
      };
    }),
  );

  server.registerTool(
    "recommend_pairings",
    {
      description: "Recommend bounded, explainable font pairings.",
      inputSchema: z
        .object({
          query: z.string().min(1).max(200),
          limit: z.number().int().min(1).max(50).default(10),
          brief: briefSchema.default({}),
        })
        .strict(),
    },
    withErrors(async ({ query, limit, brief }) => {
      const search = await dependencies.catalogue.search(query, {
        limit: 100,
      });
      return {
        pairings: recommendPairings(
          search.families,
          recommendationBrief(brief),
          { limit },
        ),
        warnings: search.warnings,
      };
    }),
  );

  server.registerTool(
    "compare_fonts",
    {
      description: "Compare two to five normalized Fontshare families.",
      inputSchema: z
        .object({
          families: z.array(familyInput).min(2).max(5),
          brief: briefSchema.default({}),
          intendedWordmark: z.string().min(1).max(256).optional(),
        })
        .strict(),
    },
    withErrors(({ families, brief, intendedWordmark }) => ({
      comparisons: compareFamilies(
        families.map(summaryFromFamily),
        recommendationBrief(brief),
      ),
      ...(intendedWordmark === undefined ? {} : { intendedWordmark }),
      warnings: [],
    })),
  );

  server.registerTool(
    "get_font_license",
    {
      description: "Return evidenced Fontshare license and packaging guidance.",
      inputSchema: z.object({ family: familyInput }).strict(),
    },
    withErrors(({ family }) => ({
      familyId: family.id,
      familyName: family.name,
      license: family.license,
      permittedWorkflowSummary:
        family.license.class === "OFL"
          ? "Local use and redistribution are permitted subject to the complete OFL notice and conditions."
          : family.license.class === "ITF_FFL"
            ? "Local logo and design use is permitted subject to the official ITF FFL."
            : "Use is blocked until official license evidence is resolved.",
      redistributionWarning:
        family.license.class === "OFL"
          ? "Bundle the complete copyright and OFL notice with redistributed font software."
          : "Do not redistribute this font binary in logo deliverables.",
      warnings: [],
    })),
  );

  server.registerTool(
    "get_embed_code",
    {
      description: "Return official Fontshare web setup guidance without inventing CDN URLs.",
      inputSchema: z.object({ family: familyInput }).strict(),
    },
    withErrors(({ family }) => ({
      familyId: family.id,
      embed: {
        setupUrl: family.familyUrl,
        availabilityWarning:
          "Remote Fontshare availability can affect production sites; verify official setup instructions before deployment.",
      },
      warnings: [],
    })),
  );

  server.registerTool(
    "download_font",
    {
      description: "Explicitly download a licensed Fontshare family into the project.",
      inputSchema: z
        .object({
          family: familyInput,
          styleIds: z.array(z.string().min(1)).min(1),
          projectRoot: z.string().min(1),
          destination: z.string().min(1).optional(),
          licenseAcknowledgement: z.enum(["OFL", "ITF_FFL", "AMBIGUOUS"]),
        })
        .strict(),
    },
    withErrors((input) =>
      downloadFont(
        {
          family: input.family,
          styleIds: input.styleIds,
          projectRoot: input.projectRoot,
          licenseAcknowledgement: input.licenseAcknowledgement,
          ...(input.destination === undefined
            ? {}
            : { destination: input.destination }),
          signal: new AbortController().signal,
        },
        dependencies.download,
      ),
    ),
  );

  server.registerTool(
    "list_downloaded_fonts",
    {
      description: "Inspect downloaded Fontshare fonts and verify their integrity.",
      inputSchema: z.object({ projectRoot: z.string().min(1) }).strict(),
    },
    withErrors((input) => listDownloadedFonts(input, dependencies.inventory)),
  );

  server.registerTool(
    "render_specimen",
    {
      description: "Render a deterministic local PNG and, when allowed, SVG specimen.",
      inputSchema: z
        .object({
          family: familyInput,
          styleId: z.string().min(1),
          projectRoot: z.string().min(1),
          fontRelativePath: z.string().min(1),
          outputRelativePath: z.string().min(1),
          text: z.string().min(1).max(256),
          width: z.number().int().min(1).max(4096),
          height: z.number().int().min(1).max(4096),
          foreground: z.string().min(1),
          background: z.string().min(1),
          tracking: z.number().finite().optional(),
        })
        .strict(),
    },
    withErrors((input) =>
      renderSpecimen(
        {
          family: input.family,
          styleId: input.styleId,
          projectRoot: input.projectRoot,
          fontRelativePath: input.fontRelativePath,
          outputRelativePath: input.outputRelativePath,
          text: input.text,
          width: input.width,
          height: input.height,
          foreground: input.foreground,
          background: input.background,
          ...(input.tracking === undefined
            ? {}
            : { tracking: input.tracking }),
          signal: new AbortController().signal,
        },
        dependencies.render,
      ),
    ),
  );

  return server;
}
