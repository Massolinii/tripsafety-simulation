import '@fontsource/jersey-20/latin-400.css'
import { createPinia } from 'pinia'
import 'pixel-objects/vue'
import { createApp } from 'vue'
import { sign } from './about'
import App from './App.vue'
import './style.css'

createApp(App).use(createPinia()).mount('#app')
sign()

// Count only visits to the standalone portfolio page.
if (location.origin === 'https://massolinii.it' && window.self === window.top) {
  const analytics = document.createElement('script')
  analytics.src = '/_vercel/insights/script.js'
  document.head.appendChild(analytics)
}
