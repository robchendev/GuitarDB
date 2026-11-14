import path from "node:path";

import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import jsxA11y from "eslint-plugin-jsx-a11y";

const sourceRoot = path.join(import.meta.dirname, "src");
const conventions = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      naming: "Use Bulletproof React kebab-case file and directory names.",
      feature:
        "Features may import only shared code or their own feature. Compose features in app/routes.",
      shared: "Shared code must not import features or application code.",
    },
  },
  create(context) {
    const source = path.relative(sourceRoot, context.filename).split(path.sep);
    const application = source[0] === "app" || source[0] === "main.tsx";
    const check = (node) => {
      const specifier = node.source?.value;
      if (typeof specifier !== "string") return;
      const target = specifier.startsWith("@/")
        ? path.resolve(sourceRoot, specifier.slice(2))
        : specifier.startsWith(".") || path.isAbsolute(specifier)
          ? path.resolve(path.dirname(context.filename), specifier)
          : null;
      if (!target) return;
      const destination = path.relative(sourceRoot, target).split(path.sep);
      const toApplication =
        destination[0] === "app" || /^main(?:\.tsx)?$/.test(destination[0]);
      if (source[0] === "features") {
        if (
          toApplication ||
          (destination[0] === "features" && destination[1] !== source[1])
        ) {
          context.report({ node: node.source, messageId: "feature" });
        }
      } else if (
        !application &&
        (toApplication || destination[0] === "features")
      ) {
        context.report({ node: node.source, messageId: "shared" });
      }
    };
    return {
      Program(node) {
        const names = source.map((part, index) =>
          index === source.length - 1
            ? part.replace(/(?:\.stories|\.test|\.d)?\.tsx?$/, "")
            : part,
        );
        if (
          names.some(
            (name) =>
              name !== "__tests__" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name),
          )
        ) {
          context.report({ node, messageId: "naming" });
        }
      },
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};

export default defineConfig([
  globalIgnores(["dist", "storybook-static"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { architecture: { rules: { conventions } } },
    rules: { "architecture/conventions": "error" },
  },
  {
    files: ["src/**/*.tsx"],
    extends: [
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
  },
  {
    files: ["src/**/*.stories.tsx"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  {
    files: ["**/*.js"],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["public/theme.js"],
    languageOptions: { globals: globals.browser },
  },
]);
