import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["src/local-runner/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^\\.\\./",
              message: "Cross-directory imports must use the @/ repository alias; keep ./ only for same-directory modules.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "dist/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);
