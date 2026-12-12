import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const NO_APP_MODULES = {
  group: ['@/modules/*', '@/app/*'],
  message: 'core/components/modul tidak boleh import dari modul lain atau app.',
}
const NO_SUPABASE = {
  group: ['@supabase/*', '@/core/sync/supabase'],
  message: 'Panggilan Supabase hanya di src/core/sync/.',
}
function boundary(files, patterns, ignores = []) {
  return [{ files, ignores, rules: { 'no-restricted-imports': ['error', { patterns }] } }]
}

export default defineConfig([
  globalIgnores(['dist', 'dev-dist', 'coverage', 'supabase/functions']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Aturan batas folder (lihat CLAUDE.md "Aturan modul")
  ...boundary(['src/core/sync/**'], [NO_APP_MODULES]),
  ...boundary(
    ['src/core/**', 'src/components/**'],
    [NO_APP_MODULES, NO_SUPABASE],
    ['src/core/sync/**'],
  ),
  ...boundary(['src/modules/**'], [NO_APP_MODULES, NO_SUPABASE]),
  ...boundary(['src/app/**', 'src/main.tsx'], [NO_SUPABASE]),
])
