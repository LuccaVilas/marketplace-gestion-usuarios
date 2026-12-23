const js = require("@eslint/js");
const { defineConfig, globalIgnores } = require("eslint/config");
const globals = require("globals");
const reactHooks = require("eslint-plugin-react-hooks");

module.exports = defineConfig([
  globalIgnores(["frontend/dist", "**/coverage"]),
  js.configs.recommended,
  {
    rules: {
      eqeqeq: "error",
      "no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
  {
    files: ["*.js", "backend/**/*.js"],
    languageOptions: { sourceType: "commonjs", globals: globals.node },
  },
  {
    files: ["backend/tests/**/*.js"],
    languageOptions: { globals: globals.jest },
  },
  {
    files: ["frontend/tests/**"],
    languageOptions: { globals: globals.vitest },
  },
  {
    files: ["frontend/**/*.{js,jsx}"],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
]);
