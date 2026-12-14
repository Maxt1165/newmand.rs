import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './components/circuit-canvas.css'
import '@xyflow/react/dist/style.css'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
