// Genera src/lib/og-fonts.ts con las fuentes de assets/fonts embebidas en base64.
// En Cloudflare Workers no hay sistema de archivos, así que la imagen de vista
// previa (opengraph-image) no puede leer las fuentes con fs: van dentro del bundle.
// Ejecutar si cambian las fuentes:  node scripts/embed-og-fonts.mjs
import { readFileSync, writeFileSync } from "node:fs";

const fonts = {
  script: "great-vibes-latin-400-normal.woff",
  serif: "cormorant-garamond-latin-500-normal.woff",
  serifItalic: "cormorant-garamond-latin-400-italic.woff",
  sans: "montserrat-latin-600-normal.woff",
};

const lines = Object.entries(fonts).map(
  ([key, file]) => `  ${key}: "${readFileSync(new URL(`../assets/fonts/${file}`, import.meta.url)).toString("base64")}",`,
);

writeFileSync(
  new URL("../src/lib/og-fonts.ts", import.meta.url),
  `// Archivo generado por scripts/embed-og-fonts.mjs. No editar a mano.\n` +
    `// Fuentes de assets/fonts (ver LICENSE.txt) en base64.\n` +
    `export const OG_FONTS_BASE64 = {\n${lines.join("\n")}\n} as const;\n`,
);
console.log("src/lib/og-fonts.ts generado");
