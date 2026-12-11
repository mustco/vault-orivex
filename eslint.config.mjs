import { defineConfig, globalIgnores } from "eslint/config";
import { createConfig as createBoundariesConfig } from "eslint-plugin-boundaries/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const architectureBoundaries = createBoundariesConfig({
  settings: {
    "boundaries/elements": [
      { type: "app", pattern: "src/app" },
      { type: "feature", pattern: "src/features/*", capture: ["feature"] },
      { type: "shared", pattern: "src/shared" },
      { type: "infrastructure", pattern: "src/infrastructure" },
    ],
  },
  rules: {
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        policies: [
          {
            from: { element: { type: "app" } },
            allow: { to: { element: { types: ["app", "feature", "shared", "infrastructure"] } } },
          },
          {
            from: { element: { type: "feature" } },
            allow: { to: { element: { types: ["shared", "infrastructure"] } } },
          },
          {
            from: { element: { type: "feature" } },
            // Feature internals stay private; cross-feature dependencies use api/<feature>.ts only.
            allow: { to: { element: { type: "feature", fileInternalPath: "api/**" } } },
          },
          {
            from: { element: { type: "shared" } },
            allow: { to: { element: { type: "shared" } } },
          },
          {
            from: { element: { type: "infrastructure" } },
            allow: { to: { element: { types: ["infrastructure", "shared"] } } },
          },
        ],
      },
    ],
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  architectureBoundaries,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
