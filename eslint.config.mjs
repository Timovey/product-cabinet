import js from '@eslint/js'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'
import { vueTsConfigs, withVueTs } from '@vue/eslint-config-typescript'
import { globalIgnores } from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

export default withVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },
  globalIgnores([
    '**/dist/**',
    '**/dist-ssr/**',
    '**/coverage/**',
    '**/node_modules/**',
    'materials/**',
    'public/invoices/**',
  ]),
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  {
    name: 'app/vue-rules',
    files: ['**/*.vue'],
    rules: {
      'vue/multi-word-component-names': ['error', { ignores: ['App'] }],
      'vue/valid-v-slot': ['error', { allowModifiers: true }],
    },
  },
  {
    name: 'app/node-scripts',
    files: ['scripts/**/*.mjs', '*.mjs'],
    languageOptions: {
      globals: globals.node,
      sourceType: 'module',
    },
    ...js.configs.recommended,
  },
  skipFormatting,
)
