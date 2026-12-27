import { createRouter, createWebHistory } from 'vue-router'
import { pages } from './navigation'
import Dashboard from './pages/Dashboard.vue'
import Section from './pages/Section.vue'
import Preferences from './pages/Preferences.vue'
const notebook = () => import('./pages/Notebook.vue')
const views = new Map([
  ['/', Dashboard], ['/sozlamalar', Preferences]
])
export const router = createRouter({history:createWebHistory(),routes:[
  ...pages.map(page => ({
    path: page.path, name: page.path, meta: { title: page.title },
    component: ['/kundalik','/oqish','/bilimlar'].includes(page.path) ? notebook : views.get(page.path) ?? Section
  })),
  {path:'/:pathMatch(.*)*',redirect:'/'}
]})
router.beforeEach(to => {
  if (typeof to.name === 'string' && to.path !== to.name) {
    return { path: to.name, query: to.query, hash: to.hash, replace: true }
  }
})
router.afterEach(to=>{document.title=String(to.meta.title)+' · Xurramov Journal'})

