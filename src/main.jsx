// core-js: polyfills de ECMAScript para navegadores antiguos (Safari/iOS viejos, etc.)
import 'core-js/stable'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'locomotive-scroll/locomotive-scroll.css'
import './styles/global.css'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
