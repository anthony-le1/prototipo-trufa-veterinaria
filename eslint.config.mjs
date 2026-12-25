import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // El prototipo estático es solo referencia visual
    "docs/prototipo/**",
    // Animación heredada del prototipo, minificada
    "src/components/sitio/crear-nala.js",
  ]),
]);

export default eslintConfig;
