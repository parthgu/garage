import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // three.js / React Three Fiber code is imperative by design: the whole point of
    // `useFrame` is to mutate cameras, materials and matrices every frame without going
    // through React. The React Compiler immutability rule doesn't model that (and this
    // project doesn't use the compiler), so it is off for the scene graph code only.
    files: ["src/components/scene/**", "src/components/lineup/LineupScene.tsx"],
    rules: { "react-hooks/immutability": "off" },
  },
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
