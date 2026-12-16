// @ts-check
import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import pluginQuery from "@tanstack/eslint-plugin-query";
import prettier from "eslint-config-prettier/flat";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/dist/**",
    "**/.next/**",
    "**/coverage/**",
    "**/src/generated/**",
    "**/next-env.d.ts",
  ]),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-console": "off",
    },
  },
  {
    // The Next.js web app: browser globals plus the Next.js, React hooks and TanStack Query rules.
    files: ["apps/web/**/*.{ts,tsx}"],
    extends: [
      nextPlugin.configs["core-web-vitals"],
      reactHooks.configs.flat["recommended-latest"],
      pluginQuery.configs["flat/recommended"],
    ],
    languageOptions: { globals: globals.browser },
    settings: { next: { rootDir: "apps/web/" } },
    rules: {
      // Module boundaries: a route group never imports another group's private folders, and the
      // shared layer never imports from app/. Promote shared code instead (see apps/web/README.md).
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^@/app/",
              message:
                "Don't import from app/. Shared code belongs in components/, service/, hooks/, lib/ or utils/.",
            },
            {
              regex: "^(\\.\\./)+\\([^)]+\\)/",
              message:
                "A route group can't import another group's files. Move the shared code to components/shared, service/, hooks/, lib/ or utils/.",
            },
          ],
        },
      ],
      // Promises passed to JSX event handlers (onClick={save}) are fine: React ignores the result.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
    },
  },
  {
    // Plain JS config files are not part of any tsconfig, so lint them without type information.
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // The hand-written service worker: a classic script in the browser's worker scope.
    files: ["apps/web/public/sw.js"],
    languageOptions: { globals: globals.serviceworker, sourceType: "script" },
  },
  prettier,
]);
