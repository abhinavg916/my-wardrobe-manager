import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import { defineConfig, globalIgnores } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const noServerImports = {
  group: ['**/server/**'],
  message: 'Browser code must not import server code. Put shared logic in shared/.',
}

export default defineConfig([
  globalIgnores(['dist', 'data', 'node_modules', 'src/routeTree.gen.ts']),

  { files: ['**/*.js'], extends: [js.configs.recommended] },

  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },

  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
    languageOptions: { globals: globals.browser },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@base-ui/react', '@base-ui/react/*'],
              message: 'Feature code uses the wrappers in @/components/ui, never Base UI directly.',
            },
            noServerImports,
          ],
        },
      ],
    },
  },
  {
    // The one place allowed to import Base UI.
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noServerImports] }] },
  },

  {
    files: ['server/**/*.ts', 'shared/**/*.ts', '*.config.{ts,js}'],
    languageOptions: { globals: globals.node },
  },
  {
    // shared/ runs in the browser and in Node, so it must stay pure.
    files: ['shared/**/*.ts'],
    ignores: ['shared/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['node:*'], message: 'shared/ runs in the browser too.' },
            { group: ['react', 'react-dom', '@tanstack/*', 'hono', 'lowdb', 'sharp'] },
            noServerImports,
          ],
        },
      ],
    },
  },

  prettier,
])
