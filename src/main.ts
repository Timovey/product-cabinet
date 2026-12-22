import { createApp } from 'vue'
import App from './App.vue'
import { createOrderRepository } from './data/createRepository'
import { orderRepositoryKey } from './composables/useOrders'
import { vuetify } from './plugins/vuetify'
import { router } from './router'
import './style.css'

const app = createApp(App)

app.provide(orderRepositoryKey, createOrderRepository())
app.use(router)
app.use(vuetify)
app.mount('#app')
