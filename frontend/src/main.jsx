import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import 'remixicon/fonts/remixicon.css'
import App from './App.jsx'
import 'highlight.js/styles/atom-one-dark.css'
import hljs from 'highlight.js'

// Expose for Markdown renderer override
window.hljs = hljs

createRoot(document.getElementById('root')).render(
  <App />
)