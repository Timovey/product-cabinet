import { createRouter, createWebHashHistory, type RouterScrollBehavior } from 'vue-router'
import DashboardPage from '../pages/DashboardPage.vue'
import NotFoundPage from '../pages/NotFoundPage.vue'
import OrderPage from '../pages/OrderPage.vue'

const scrollBehavior: RouterScrollBehavior = (to) => {
  if (to.name === 'order') {
    return { top: 0 }
  }

  return undefined
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: DashboardPage },
    { path: '/orders/:number', name: 'order', component: OrderPage, props: true },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage },
  ],
  scrollBehavior,
})

export { router }
