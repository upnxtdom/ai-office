import type { Agent, OfficeConfig } from "../config/schema";

export function OrgChart({ config }: { config: OfficeConfig }) {
  function branch(agent: Agent) {
    const team = config.agents.filter(
      (member) => member.reportsTo === agent.id,
    );
    return (
      <li key={agent.id}>
        <div className="org-person">
          <span
            className="agent-dot"
            style={{ background: agent.avatar.color }}
          />
          <div>
            <strong>
              {agent.name}
              {agent.archived ? " · Archived" : ""}
            </strong>
            <p>{agent.role}</p>
          </div>
        </div>
        {team.length > 0 && <ul>{team.map(branch)}</ul>}
      </li>
    );
  }
  return (
    <section className="org-chart" aria-label="Reporting lines">
      <ul>{config.agents.filter((agent) => !agent.reportsTo).map(branch)}</ul>
    </section>
  );
}
