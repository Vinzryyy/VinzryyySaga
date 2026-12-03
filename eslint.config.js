import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    // The ArmeniacaTown 3D scenes (react-three-fiber) seed random geometry,
    // particles and timings in useMemo/useRef on purpose. The purity and
    // immutability rules exist for the React Compiler, which this project
    // doesn't run (vite.config.js uses plain react()), so they're off here
    // instead of rewriting a few hundred deliberate Math.random() calls.
    files: ['src/pages/Taman*.jsx', 'src/components/taman/**/*.{js,jsx}'],
    rules: {
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
      // These scene files run to thousands of lines and keep a few unused
      // props and loop indexes between iterations; the dead declarations
      // went on 2 Dec 2026. Shown as warnings so they don't block CI.
      'no-unused-vars': ['warn', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    files: ['*.js', 'api/**/*.js', 'scripts/**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
])
