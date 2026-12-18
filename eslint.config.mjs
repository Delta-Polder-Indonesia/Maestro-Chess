import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const eslintConfig = [
  {
    ignores: ["**/.*", "**/dist/**", "**/out/**", "**/next-env.d.ts", "public/engine/**", "public/fairy/**", "src/openchess/**"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    // Native images for static export: shared Gambar and piece-set assets.
    files: ["src/components/ui/Gambar.jsx", "src/components/svg/catur/piece.jsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  {
    // Preserve the repository's existing destructuring and unused-parameter rules after relocation.
    files: ["src/modul/koleksi/repository/partai.js"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", {
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
        caughtErrorsIgnorePattern: "^_",
        ignoreRestSiblings: true,
      }],
    },
  },
  {
    files: ["src/halaman/Analisa/**/*.{js,jsx}", "src/halaman/TekaTeki/**/*.{js,jsx}", "src/halaman/Wawasan/**/*.{js,jsx}", "src/halaman/Database/**/*.{js,jsx}", "src/halaman/Akun/**/*.{js,jsx}", "src/halaman/Pengaturan/**/*.{js,jsx}", "src/halaman/Variants/**/*.{js,jsx}"],
    rules: {
      // Static export has no Next image optimizer; player avatars and local
      // flags deliberately use native images, as in the source workspace.
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-unused-vars": ["warn", {
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
        caughtErrorsIgnorePattern: "^_",
        ignoreRestSiblings: true,
      }],
    },
  },
];

export default eslintConfig;
