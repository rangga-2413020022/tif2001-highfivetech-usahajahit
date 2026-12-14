// Konfigurasi ESLint 9 (flat config) — Peran 3 DevOps & QA, Tugas 3 Sprint 1.
// Pemeriksa format dan kualitas kode untuk monorepo client/ + server/.
// Jalankan: npm run lint  (atau: npx eslint .)
import js from '@eslint/js';
import globals from 'globals';

const baseRules = {
  'no-unused-vars': 'warn',
  'no-undef': 'error',
  eqeqeq: ['error', 'always'],
  'no-var': 'error',
  'prefer-const': 'warn',
  // Kode produksi (client/server): console.* diperingatkan agar tidak
  // tertinggal di rilis. Test suite dan berkas konfigurasi menimpa aturan
  // ini menjadi 'off' karena keluaran konsol di sana wajar untuk debugging.
  'no-console': 'warn',
};

const nonProductionRules = {
  ...baseRules,
  'no-console': 'off',
};

export default [
  // Berkas yang tidak diperiksa.
  {
    ignores: ['**/node_modules/**', '**/dist/**', 'client/dist/**'],
  },

  // Aturan dasar yang direkomendasikan ESLint.
  js.configs.recommended,

  // Kode klien (React/Vite, berjalan di browser).
  {
    files: ['client/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: baseRules,
  },

  // Kode server (Node.js/Express, CommonJS).
  {
    files: ['server/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
      },
    },
    rules: baseRules,
  },

  // Test suite QA (Node.js, ES module, node:test).
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    rules: nonProductionRules,
  },

  // Berkas konfigurasi root (ES module).
  {
    files: ['*.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    rules: nonProductionRules,
  },
];
