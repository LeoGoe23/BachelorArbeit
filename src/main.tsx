import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Graphik1Page from './Graphik1Page.tsx'
import Graphik2Page from './Graphik2Page.tsx'
import Graphik3Page from './Graphik3Page.tsx'
import Graphik4Page from './Graphik4Page.tsx'

const path = window.location.pathname.replace(/\/$/, '') || '/'
const RootComponent = path === '/graphik1' ? Graphik1Page : path === '/graphik2' ? Graphik2Page : path === '/graphik3' ? Graphik3Page : path === '/graphik4' ? Graphik4Page : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootComponent />
  </StrictMode>,
)
