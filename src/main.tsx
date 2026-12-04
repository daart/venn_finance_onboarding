import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app'
import './styles/global.less'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Missing React root element')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
