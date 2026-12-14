import type { OfficeConfig } from './config/schema'
import { Floor } from './office/Floor'
import './styles.css'

export function App({ config }: { config: OfficeConfig }) {
  return <main className="shell"><header className="topbar"><strong>{config.office.name}</strong></header>
    <div className="workspace"><div className="section-head"><h1>Office floor</h1></div>
      <Floor config={config} states={Object.fromEntries(config.agents.map(agent => [agent.id, agent.demoState]))}
        pulses={{}} day={false} speed={1} /></div></main>
}
