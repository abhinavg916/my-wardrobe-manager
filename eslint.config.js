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

const noBaseUiImports = {
  group: ['@base-ui/react', '@base-ui/react/*', '@/components/shadcn/*'],
  message:
    'App code uses the wrappers in @/components/ui, never Base UI or the shadcn components directly.',
}

// Pages in src/features/ don't import each other: what several of them need lives in src/common/.
const noCrossFeatureImports = {
  group: ['../*/*', '../../*/*', '@/features/*'],
  message: 'Import shared pieces from @/common (or move them there), never from another feature.',
}

// Frontend code has no comments at all (project rule). Inline eslint-disable directives are
// switched off for those files too, so the rule can't be silenced.
const local = {
  rules: {
    'no-comments': {
      meta: {
        type: 'suggestion',
        schema: [],
        messages: { comment: 'No comments in frontend code.' },
      },
      create: (context) => ({
        Program() {
          for (const comment of context.sourceCode.getAllComments()) {
            context.report({ loc: comment.loc, messageId: 'comment' })
          }
        },
      }),
    },
  },
}

export default defineConfig([
  globalIgnores(['dist', 'dist-pages', 'data', 'node_modules', 'src/routeTree.gen.ts']),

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
      // TanStack Router redirects by throwing redirect(), which isn't an Error.
      '@typescript-eslint/only-throw-error': [
        'error',
        { allow: [{ from: 'package', package: '@tanstack/router-core', name: 'Redirect' }] },
      ],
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
          patterns: [noBaseUiImports, noServerImports],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noBaseUiImports, noServerImports, noCrossFeatureImports] },
      ],
    },
  },
  {
    files: ['src/common/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noBaseUiImports,
            noServerImports,
            { group: ['@/features/*'], message: 'src/common/ must not depend on a feature.' },
          ],
        },
      ],
    },
  },
  {
    // The only places allowed to import Base UI: shadcn's components (kept as the shadcn CLI
    // writes them) and the wrappers built on them.
    files: ['src/components/ui/**/*.{ts,tsx}', 'src/components/shadcn/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noServerImports] }] },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'vite.config.ts'],
    plugins: { local },
    linterOptions: { noInlineConfig: true },
    rules: { 'local/no-comments': 'error' },
  },

  {
    files: ['server/**/*.ts', 'shared/**/*.ts', '*.config.{ts,js}'],
    languageOptions: { globals: globals.node },
  },
  {
    // shared/ runs in the browser and in Node, so it must stay pure.
    files: ['shared/**/*.ts'],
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
