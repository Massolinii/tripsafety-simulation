import '@fontsource/jersey-20/latin-400.css'
import { createPinia } from 'pinia'
import 'pixel-objects/vue'
import { createApp } from 'vue'
import { sign } from './about'
import App from './App.vue'
import './style.css'

createApp(App).use(createPinia()).mount('#app')
sign()
