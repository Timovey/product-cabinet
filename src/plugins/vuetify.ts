import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { ru } from 'vuetify/locale'

const vuetify = createVuetify({
  locale: {
    locale: 'ru',
    messages: { ru },
  },
  theme: {
    defaultTheme: 'cabinet',
    themes: {
      cabinet: {
        dark: false,
        colors: {
          background: '#eef2f5',
          surface: '#ffffff',
          primary: '#0f6e6b',
          secondary: '#5b6b7a',
          error: '#8d2f2f',
          warning: '#8a5410',
          success: '#1d6b3c',
          info: '#0f6e6b',
        },
      },
    },
  },
  defaults: {
    VCard: { rounded: 'lg', elevation: 0, border: true },
    VBtn: { rounded: 'lg' },
  },
})

export { vuetify }
