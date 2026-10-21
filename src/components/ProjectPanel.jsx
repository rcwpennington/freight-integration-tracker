import { useEffect, useRef, useState } from 'react';
import {
  CONNECTIONS, DOC_STATUSES, PHASES, SETS, SET_IDS, SET_STATUSES,
  businessDaysBetween, formatDate, health, phaseIndex, phaseName, progress, today,
} from '../lib/model.js';
import { HealthPill } from './bits.jsx';

const TABS = ['Overview', 'Transaction sets', 'Milestones', 'Documents', 'Contacts', 'Activity'];

export function ProjectPanel({ project, uid, onUpdate, onClose, onEscalate, onDelete }) {
  const [tab, setTab] = useState('Overview');
  const panelRef = useRef(null);
  const h = health(project);
  const pr = progress(project);
  const set = (change, log) => onUpdate(project.id, change, log);

  useEffect(() => {
    panelRef.current?.focus();
  }, [project.id]);

  return (
    <div className="scrim scrim--panel" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside
        className="panel"
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`${project.partner} details`}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <header className="panel__head">
          <div className="panel__title">
            <span className={`kind kind--${project.kind.toLowerCase()}`}>{project.kind}</span>
            <h2>{project.partner}</h2>
            <HealthPill h={h} />
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close details">✕</button>
        </header>

        <ol className="stepper" aria-label="Phase">
          {PHASES.map((p, i) => (
            <li key={p.id} className={i < phaseIndex(project.phase) ? 'is-done' : p.id === project.phase ? 'is-current' : ''}>
              <button
                onClick={() => p.id !== project.phase && set({ phase: p.id }, `Moved from ${phaseName(project.phase)} to ${p.name}.`)}
                aria-current={p.id === project.phase ? 'step' : undefined}
                title={`Move to ${p.name}`}
              >
                <span className="stepper__dot" aria-hidden="true">{i < phaseIndex(project.phase) ? '✓' : i + 1}</span>
                <span className="stepper__name">{p.short}</span>
              </button>
            </li>
          ))}
        </ol>

        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`tab${tab === t ? ' is-active' : ''}`} onClick={() => setTab(t)}>
              {t}
              {t === 'Milestones' && <span className="tab__count">{pr.done}/{pr.total}</span>}
              {t === 'Documents' && <span className="tab__count">{project.documents.filter((d) => d.status === 'Approved' || d.status === 'Received').length}/{project.documents.length}</span>}
            </button>
          ))}
        </nav>

        <div className="panel__body">
          {tab === 'Overview' && <Overview project={project} h={h} pr={pr} set={set} onEscalate={onEscalate} onDelete={onDelete} />}
          {tab === 'Transaction sets' && <SetsTab project={project} set={set} />}
          {tab === 'Milestones' && <MilestonesTab project={project} set={set} uid={uid} />}
          {tab === 'Documents' && <DocumentsTab project={project} set={set} uid={uid} />}
          {tab === 'Contacts' && <ContactsTab project={project} set={set} uid={uid} />}
          {tab === 'Activity' && <ActivityTab project={project} set={set} uid={uid} />}
        </div>
      </aside>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
    </label>
  );
}

function Overview({ project, h, pr, set, onEscalate, onDelete }) {
  const nextUp = project.milestones.filter((m) => !m.done).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
  const quiet = businessDaysBetween(project.lastActivity, today());
  return (
    <div className="stack">
      <section className={`callout callout--${h.level}`}>
        <div className="callout__head">
          <strong>{h.level === 'escalate' ? 'This integration is dragging' : h.level === 'risk' ? 'Watch this one' : h.level === 'done' ? 'Live and handed off' : 'On track'}</strong>
          {(h.level === 'escalate' || h.level === 'risk') && (
            <button className="btn btn--danger btn--sm" onClick={onEscalate}>Draft escalation email</button>
          )}
        </div>
        {h.reasons.length > 0 ? (
          <ul className="callout__list">{h.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        ) : (
          <p className="muted">Nothing overdue. Last activity {quiet === 0 ? 'today' : `${quiet} business day${quiet === 1 ? '' : 's'} ago`}.</p>
        )}
        {project.lastEscalated && <p className="muted small">Last escalated {formatDate(project.lastEscalated)}.</p>}
      </section>

      <div className="grid-2">
        <Field label="Trading partner">
          <input value={project.partner} onChange={(e) => set({ partner: e.target.value })} />
        </Field>
        <Field label="Owner">
          <input value={project.owner} onChange={(e) => set({ owner: e.target.value })} />
        </Field>
        <Field label="Type">
          <select value={project.kind} onChange={(e) => set({ kind: e.target.value })}>
            <option>EDI</option><option>API</option>
          </select>
        </Field>
        <Field label="Connection">
          <select value={project.connection} onChange={(e) => set({ connection: e.target.value })}>
            {CONNECTIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Kickoff">
          <input type="date" value={project.kickoff} onChange={(e) => set({ kickoff: e.target.value })} />
        </Field>
        <Field label="Target go-live">
          <input type="date" value={project.targetGoLive || ''} onChange={(e) => set({ targetGoLive: e.target.value }, `Target go-live changed to ${formatDate(e.target.value)}.`)} />
        </Field>
        <Field label="Priority">
          <select value={project.priority} onChange={(e) => set({ priority: e.target.value })}>
            <option>High</option><option>Normal</option><option>Low</option>
          </select>
        </Field>
        <Field label="Progress">
          <div className="progress-field">
            <div className="bar"><span style={{ width: `${pr.pct}%` }} /></div>
            <span className="mono small">{pr.done}/{pr.total} milestones</span>
          </div>
        </Field>
      </div>

      <section>
        <h3 className="h3">Next up</h3>
        {nextUp.length === 0 ? <p className="muted">All milestones done.</p> : (
          <ul className="list">
            {nextUp.map((m) => {
              const late = m.due < today() ? businessDaysBetween(m.due, today()) : 0;
              return (
                <li key={m.id} className="list__row">
                  <span className="tag">{phaseName(m.phase)}</span>
                  <span className="grow">{m.name}</span>
                  <span className={late ? 'late' : 'muted'}>{late ? `${late}d late` : formatDate(m.due)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="danger-zone">
        <button className="btn btn--ghost btn--sm" onClick={() => {
          if (window.confirm(`Delete the ${project.partner} integration? This can't be undone (unless you exported it).`)) onDelete();
        }}>Delete integration</button>
      </div>
    </div>
  );
}

function SetsTab({ project, set }) {
  const inScope = new Set(project.sets.map((s) => s.id));
  const changeStatus = (id, status) =>
    set((p) => ({ ...p, sets: p.sets.map((s) => (s.id === id ? { ...s, status } : s)) }), `${id} ${SETS[id].name} → ${status}.`);
  const toggleScope = (id) =>
    set(
      (p) => ({
        ...p,
        sets: inScope.has(id)
          ? p.sets.filter((s) => s.id !== id)
          : [...p.sets, { id, status: 'Not started' }].sort((a, b) => SET_IDS.indexOf(a.id) - SET_IDS.indexOf(b.id)),
      }),
      inScope.has(id) ? `${id} removed from scope.` : `${id} added to scope.`
    );

  return (
    <div className="stack">
      <p className="muted small">Each set moves Not started → Mapping → Testing → Certified → Live. Click a step to set it.</p>
      <ul className="setgrid">
        {SET_IDS.map((id) => {
          const s = project.sets.find((x) => x.id === id);
          return (
            <li key={id} className={`setrow${s ? '' : ' is-out'}`}>
              <div className="setrow__name">
                <span className="setrow__id">{id}</span>
                <span>
                  <strong>{SETS[id].name}</strong>
                  <span className="muted small"> {SETS[id].note}</span>
                </span>
                <label className="toggle small">
                  <input type="checkbox" checked={!!s} onChange={() => toggleScope(id)} /> In scope
                </label>
              </div>
              {s && (
                <div className="seg" role="radiogroup" aria-label={`${id} status`}>
                  {SET_STATUSES.map((st, i) => (
                    <button
                      key={st}
                      role="radio"
                      aria-checked={s.status === st}
                      className={`seg__btn${SET_STATUSES.indexOf(s.status) >= i ? ' is-filled' : ''}${s.status === st ? ' is-current' : ''}`}
                      onClick={() => s.status !== st && changeStatus(id, st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MilestonesTab({ project, set, uid }) {
  const [adding, setAdding] = useState({ phase: project.phase === 'live' ? 'hypercare' : project.phase, name: '', due: today() });
  const t = today();
  const toggle = (m) =>
    set(
      (p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done, doneAt: x.done ? null : t } : x)) }),
      m.done ? `Reopened “${m.name}”.` : `Completed “${m.name}”.`
    );
  const setDue = (m, due) =>
    set((p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, due } : x)) }), `“${m.name}” due date → ${formatDate(due)}.`);

  return (
    <div className="stack">
      {PHASES.filter((p) => p.id !== 'live').map((phase) => {
        const items = project.milestones.filter((m) => m.phase === phase.id);
        const done = items.filter((m) => m.done).length;
        return (
          <section key={phase.id} className={`msgroup${phase.id === project.phase ? ' is-current' : ''}`}>
            <h3 className="msgroup__head">
              {phase.name}
              <span className="mono small muted">{done}/{items.length}</span>
            </h3>
            <ul className="list">
              {items.map((m) => {
                const late = !m.done && m.due < t ? businessDaysBetween(m.due, t) : 0;
                return (
                  <li key={m.id} className={`list__row ms${m.done ? ' is-done' : ''}${late ? ' is-late' : ''}`}>
                    <label className="ms__check">
                      <input type="checkbox" checked={m.done} onChange={() => toggle(m)} />
                      <span>{m.name}</span>
                    </label>
                    {late > 0 && <span className="late">{late}d late</span>}
                    {m.done ? (
                      <span className="muted small">Done {formatDate(m.doneAt)}</span>
                    ) : (
                      <input type="date" className="ms__due" value={m.due} onChange={(e) => setDue(m, e.target.value)} aria-label={`Due date for ${m.name}`} />
                    )}
                    <button className="icon-btn icon-btn--sm" aria-label={`Remove ${m.name}`} onClick={() =>
                      set((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }), `Removed milestone “${m.name}”.`)}>✕</button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <form className="addrow" onSubmit={(e) => {
        e.preventDefault();
        if (!adding.name.trim()) return;
        set((p) => ({ ...p, milestones: [...p.milestones, { id: uid('m'), phase: adding.phase, name: adding.name.trim(), due: adding.due, done: false, doneAt: null }] }),
          `Added milestone “${adding.name.trim()}”.`);
        setAdding({ ...adding, name: '' });
      }}>
        <select value={adding.phase} onChange={(e) => setAdding({ ...adding, phase: e.target.value })} aria-label="Phase">
          {PHASES.filter((p) => p.id !== 'live').map((p) => <option key={p.id} value={p.id}>{p.short}</option>)}
        </select>
        <input placeholder="Add a milestone…" value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} aria-label="Milestone name" />
        <input type="date" value={adding.due} onChange={(e) => setAdding({ ...adding, due: e.target.value })} aria-label="Due date" />
        <button className="btn btn--sm">Add</button>
      </form>
    </div>
  );
}

function DocumentsTab({ project, set, uid }) {
  const [name, setName] = useState('');
  const change = (d, patch, log) => set((p) => ({ ...p, documents: p.documents.map((x) => (x.id === d.id ? { ...x, ...patch } : x)) }), log);
  return (
    <div className="stack">
      <ul className="list">
        {project.documents.map((d) => (
          <li key={d.id} className="list__row doc">
            <span className={`docdot docdot--${DOC_STATUSES.indexOf(d.status)}`} aria-hidden="true" />
            <span className="grow">{d.name}</span>
            <input className="doc__link" placeholder="Link (SharePoint, Drive…)" value={d.link} onChange={(e) => change(d, { link: e.target.value })} aria-label={`Link for ${d.name}`} />
            {d.link && /^https?:\/\//.test(d.link) && <a className="small" href={d.link} target="_blank" rel="noreferrer">Open</a>}
            <select value={d.status} onChange={(e) => change(d, { status: e.target.value }, `${d.name}: ${e.target.value}.`)} aria-label={`Status for ${d.name}`}>
              {DOC_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <form className="addrow" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        set((p) => ({ ...p, documents: [...p.documents, { id: uid('d'), name: name.trim(), status: 'Needed', link: '' }] }), `Added document “${name.trim()}”.`);
        setName('');
      }}>
        <input placeholder="Add a document to gather…" value={name} onChange={(e) => setName(e.target.value)} aria-label="Document name" />
        <button className="btn btn--sm">Add</button>
      </form>
    </div>
  );
}

function ContactsTab({ project, set, uid }) {
  const change = (c, patch) => set((p) => ({ ...p, contacts: p.contacts.map((x) => (x.id === c.id ? { ...x, ...patch } : x)) }));
  return (
    <div className="stack">
      <p className="muted small">People marked <strong>Escalate</strong> receive escalation emails, from you or from the AI assistant. Nobody else does.</p>
      <ul className="contacts">
        {project.contacts.map((c) => (
          <li key={c.id} className="contact">
            <input value={c.name} placeholder="Name" onChange={(e) => change(c, { name: e.target.value })} aria-label="Name" />
            <input value={c.role} placeholder="Role" onChange={(e) => change(c, { role: e.target.value })} aria-label="Role" />
            <input value={c.company} placeholder="Company" onChange={(e) => change(c, { company: e.target.value })} aria-label="Company" />
            <input type="email" value={c.email} placeholder="Email" onChange={(e) => change(c, { email: e.target.value })} aria-label="Email" />
            <label className="toggle small">
              <input type="checkbox" checked={c.escalate} onChange={(e) => change(c, { escalate: e.target.checked })} /> Escalate
            </label>
            <button className="icon-btn icon-btn--sm" aria-label={`Remove ${c.name || 'contact'}`} onClick={() =>
              set((p) => ({ ...p, contacts: p.contacts.filter((x) => x.id !== c.id) }), `Removed contact ${c.name}.`)}>✕</button>
          </li>
        ))}
      </ul>
      <button className="btn btn--sm" onClick={() =>
        set((p) => ({ ...p, contacts: [...p.contacts, { id: uid('c'), name: '', role: '', company: '', email: '', escalate: false }] }))}>
        Add contact
      </button>
    </div>
  );
}

function ActivityTab({ project, set, uid }) {
  const [text, setText] = useState('');
  return (
    <div className="stack">
      <form className="note-form" onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        set((p) => p, text.trim());
        setText('');
      }}>
        <textarea rows={3} placeholder="Add an update: what happened, what's next, who owes what…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Update" />
        <button className="btn btn--primary btn--sm">Post update</button>
      </form>
      <ol className="feed">
        {project.activity.map((a) => (
          <li key={a.id} className={`feed__item feed__item--${a.source}`}>
            <div className="feed__meta">
              <strong>{a.author}</strong>
              {a.source === 'ai' && <span className="tag tag--ai">AI update</span>}
              <span className="muted small">{formatDate(a.at.slice(0, 10))} {a.at.slice(11, 16)}</span>
            </div>
            <p>{a.text}</p>
          </li>
        ))}
        {project.activity.length === 0 && <li className="muted">No activity yet.</li>}
      </ol>
    </div>
  );
}
