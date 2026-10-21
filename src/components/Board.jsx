import { useState } from 'react';
import { PHASES, formatDate, health, phaseName, progress } from '../lib/model.js';
import { HealthPill, SetChips } from './bits.jsx';

const SEVERITY = { escalate: 0, risk: 1, ok: 2, done: 3 };

export function sortForBoard(projects) {
  return [...projects].sort((a, b) => {
    const ha = health(a), hb = health(b);
    return SEVERITY[ha.level] - SEVERITY[hb.level] || (a.targetGoLive || '').localeCompare(b.targetGoLive || '');
  });
}

function Card({ project, onOpen, onDragStart }) {
  const h = health(project);
  const pr = progress(project);
  return (
    <li
      className={`card card--${h.level}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', project.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(project.id);
      }}
    >
      <button className="card__open" onClick={() => onOpen(project.id)} aria-label={`Open ${project.partner}`}>
        <div className="card__top">
          <span className={`kind kind--${project.kind.toLowerCase()}`}>{project.kind}</span>
          <span className="card__conn">{project.connection}</span>
          {project.priority === 'High' && <span className="prio" title="High priority">▲ High</span>}
        </div>
        <h3 className="card__title">{project.partner}</h3>
        <SetChips sets={project.sets} />
        <div className="bar" aria-label={`${pr.done} of ${pr.total} milestones done`}>
          <span style={{ width: `${pr.pct}%` }} />
        </div>
        <div className="card__foot">
          <HealthPill h={h} />
          <span className="card__date" title="Target go-live">Go-live {formatDate(project.targetGoLive)}</span>
        </div>
        {h.level === 'escalate' || h.level === 'risk' ? <p className="card__why">{h.reasons[0]}</p> : null}
        <div className="card__owner">
          <span className="avatar" aria-hidden="true">{initials(project.owner)}</span>
          {project.owner || 'Unassigned'}
        </div>
      </button>
    </li>
  );
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
}

export function Board({ projects, onOpen, onMove }) {
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  return (
    <div className="board" role="list" aria-label="Integration board">
      {PHASES.map((phase) => {
        const items = sortForBoard(projects.filter((p) => p.phase === phase.id));
        const hot = items.filter((p) => health(p).level === 'escalate').length;
        return (
          <section
            key={phase.id}
            role="listitem"
            className={`column${over === phase.id ? ' is-over' : ''}`}
            aria-label={`${phase.name}: ${items.length}`}
            onDragOver={(e) => {
              if (!dragging) return;
              e.preventDefault();
              setOver(phase.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData('text/plain') || dragging;
              setOver(null);
              setDragging(null);
              const p = projects.find((x) => x.id === id);
              if (p && p.phase !== phase.id) onMove(id, phase.id, `Moved from ${phaseName(p.phase)} to ${phase.name}.`);
            }}
          >
            <header className="column__head">
              <h2>{phase.name}</h2>
              <span className="column__count">{items.length}</span>
              {hot > 0 && <span className="column__hot" title={`${hot} need escalation`}>{hot} ⚑</span>}
            </header>
            <ul className="column__cards" onDragEnd={() => { setDragging(null); setOver(null); }}>
              {items.map((p) => (
                <Card key={p.id} project={p} onOpen={onOpen} onDragStart={setDragging} />
              ))}
              {items.length === 0 && <li className="column__empty">Drop a card here</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
