// eslint.config.mjs
// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'
import globals from 'globals'

export default withNuxt(
  {    
    ignores: ['public/libs/**', '**/*.min.js']
  },
  {
    languageOptions: {
      globals: {        
        ...globals.worker
      }
    },
    rules: {
      'vue/multi-word-component-names': 'off',
      'no-unused-vars': 'warn',
      'no-empty': ['error', { allowEmptyCatch: true }]
    }
  }
)

