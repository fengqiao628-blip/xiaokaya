import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import { AppearanceProvider } from '../../appearance/AppearanceProvider'
import { RewardArtProvider } from '../../rewards/RewardArt'
import './styles.css'
import './workspace.css'
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppearanceProvider>
      <RewardArtProvider>
        <App />
      </RewardArtProvider>
    </AppearanceProvider>
  </React.StrictMode>,
)
