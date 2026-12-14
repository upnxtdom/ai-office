import type { OfficeConfig } from './config/schema'

export function App({ config }: { config: OfficeConfig }) {
  return <main><h1>{config.office.name}</h1>{config.departments.map((room) => <section key={room.id}>
    <h2>{room.name}</h2><ul>{config.agents.filter((agent) => agent.dept === room.id).map((agent) =>
      <li key={agent.id}>{agent.name} · {agent.role}</li>
    )}</ul>
  </section>)}</main>
}
