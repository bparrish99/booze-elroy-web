import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["src/**/*.js", "tests/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        ...globals.browser, ...globals.node,
        BoozeCore: "readonly", BoozeAudio: "readonly", BoozeRave: "readonly", BoozeLiving: "readonly", BoozeChristmas: "readonly", BoozeElroids: "readonly", BoozeInvaders: "readonly", BoozeLastCall: "readonly", BoozeReplay: "readonly", BoozeRender: "readonly", BoozeScoreKey: "readonly", BoozeLeaderboard: "readonly", BoozeRewind: "readonly", BoozeTips: "readonly", BoozeAccount: "readonly", BoozeAchievements: "readonly",
      },
    },
  },
  {
    files: ["netlify/**/*.mjs", "tests/**/*.mjs", "tools/**/*.mjs"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.node } },
  },
  // the maze editor's page script runs in the browser
  { files: ["tools/maze-editor/editor.mjs"], languageOptions: { globals: { ...globals.browser } } },
  // Playwright page.evaluate() callbacks run in the page
  { files: ["tests/**/*.mjs"], languageOptions: { globals: { ...globals.browser } } },
];
