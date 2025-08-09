import { ConnectButton } from '@mysten/dapp-kit'
import { SwapWidget } from './components/SwapWidget'
import './App.css'

function App() {
  return (
    <div className="app">
      <div className="app-header">
        <div className="header-content">
          <h1>SUI Cross-Chain Swap</h1>
          <p>Powered by 1-Click API and NEAR Intents</p>
        </div>
        <div className="wallet-connection">
          <ConnectButton />
        </div>
      </div>
      <div className="app-main">
        <SwapWidget />
      </div>
      <div className="app-footer">
        <p>Built with React + Vite + TypeScript</p>
      </div>
    </div>
  )
}

export default App
