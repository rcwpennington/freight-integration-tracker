import { useState } from 'react';
import { CONNECTIONS, SETS, SET_IDS, escalationEmail, formatDate, health, phaseName, progress, today, businessDaysBetween } from '../lib/model.js';
import { blankProject } from '../lib/store.js';
import { Dialog, HealthPill, SetChips } from './bits.jsx';
import { sortForBoard } from './Board.jsx';

export function ListView({ projects, onOpen }) {
  return (
    <div className="tablewrap">
      <table className="table">
        <thead>
          <tr>
            <th>Partner</th><th>Type</th><th>Phase</th><th>Sets</th><th>Progress</th><th>Go-live</th><th>Health</th><th>Last activity</th><th>Owner</th>
          </tr>
        </thead>
        <tbody>
          {sortForBoard(projects).map((p) => {
            const h = health(p);
            const pr = progress(p);
            const quiet = businessDaysBetween(p.lastActivity, today());
            return (
              <tr key={p.id} onClick={() => onOpen(p.id)}>
                <td><button className="linklike" onClick={(e) => { e.stopPropagation(); onOpen(p.id); }}>{p.partner}</button></td>
                <td><span className={`kind kind--${p.kind.toLowerCase()}`}>{p.kind}</span> <span className="muted small">{p.connection}</span></td>
                <td>{phaseName(p.phase)}</td>
                <td><SetChips sets={p.sets} /></td>
                <td><div className="bar bar--inline"><span style={{ width: `${pr.pct}%` }} /></div><span className="mono small">{pr.pct}%</span></td>
                <td className="nowrap">{formatDate(p.targetGoLive)}</td>
                <td><HealthPill h={h} /></td>
                <td className="nowrap">{quiet === 0 ? 'Today' : `${quiet} bus. day${quiet === 1 ? '' : 's'} ago`}</td>
                <td className="nowrap">{p.owner}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {projects.length === 0 && <p className="muted pad">No integrations match.</p>}
    </div>
  );
}

export function NewProjectDialog({ onClose, onCreate, defaultOwner }) {
  const [form, setForm] = useState({ partner: '', kind: 'EDI', connection: 'AS2', owner: defaultOwner, kickoff: today(), sets: [...SET_IDS] });
  const toggle = (id) => setForm((f) => ({ ...f, sets: f.sets.includes(id) ? f.sets.filter((s) => s !== id) : SET_IDS.filter((s) => s === id || f.sets.includes(s)) }));
  return (
    <Dialog title="New integration" onClose={onClose}>
      <form className="stack pad" onSubmit={(e) => {
        e.preventDefault();
        if (!form.partner.trim() || form.sets.length === 0) return;
        onCreate(blankProject({ ...form, partner: form.partner.trim() }));
      }}>
        <label className="field"><span className="field__label">Trading partner</span>
          <input autoFocus required value={form.partner} onChange={(e) => setForm({ ...form, partner: e.target.value })} placeholder="e.g. Acme Foods" />
        </label>
        <div className="grid-2">
          <label className="field"><span className="field__label">Type</span>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value, connection: e.target.value === 'API' ? 'REST API' : 'AS2' })}>
              <option>EDI</option><option>API</option>
            </select>
          </label>
          <label className="field"><span className="field__label">Connection</span>
            <select value={form.connection} onChange={(e) => setForm({ ...form, connection: e.target.value })}>
              {CONNECTIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field"><span className="field__label">Owner</span>
            <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
          </label>
          <label className="field"><span className="field__label">Kickoff date</span>
            <input type="date" value={form.kickoff} onChange={(e) => setForm({ ...form, kickoff: e.target.value })} />
          </label>
        </div>
        <fieldset className="field">
          <legend className="field__label">Transaction sets in scope</legend>
          <div className="checks">
            {SET_IDS.map((id) => (
              <label key={id} className="check">
                <input type="checkbox" checked={form.sets.includes(id)} onChange={() => toggle(id)} />
                <span><strong>{id}</strong> {SETS[id].name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="muted small">Starts with the standard milestone plan (about 8 weeks from kickoff to hypercare exit) and the {form.kind} document checklist. You can change any of it afterwards.</p>
        <div className="row-end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={!form.partner.trim() || form.sets.length === 0}>Create</button>
        </div>
      </form>
    </Dialog>
  );
}

export function EscalationDialog({ project, onClose, onSent }) {
  const draft = escalationEmail(project);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [copied, setCopied] = useState(false);
  const to = draft.to.map((c) => c.email).join(',');
  const mailto = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <Dialog title="Escalation email" onClose={onClose} wide>
      <div className="stack pad">
        <div className="field">
          <span className="field__label">To (contacts marked Escalate)</span>
          {draft.to.length ? (
            <div className="recips">{draft.to.map((c) => <span key={c.id} className="recip">{c.name} <span className="muted">&lt;{c.email}&gt;</span></span>)}</div>
          ) : <p className="late small">No contacts are marked Escalate with an email address. Add them on the Contacts tab.</p>}
        </div>
        <label className="field"><span className="field__label">Subject</span>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="field"><span className="field__label">Message</span>
          <textarea rows={14} value={body} onChange={(e) => setBody(e.target.value)} className="mono-area" />
        </label>
        <div className="row-end">
          <button className="btn" onClick={async () => {
            try {
              await navigator.clipboard.writeText(`To: ${to}\nSubject: ${subject}\n\n${body}`);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}>{copied ? 'Copied' : 'Copy'}</button>
          <a className={`btn btn--primary${draft.to.length ? '' : ' is-disabled'}`} href={draft.to.length ? mailto : undefined}
            onClick={() => draft.to.length && onSent()}>Open in email app</a>
        </div>
        <p className="muted small">Opening it in your email app logs the escalation on this integration. Nothing is sent until you press Send there.</p>
      </div>
    </Dialog>
  );
}

export function AiDialog({ onClose, onExport, onImport, importError }) {
  return (
    <Dialog title="Keep it updated with AI" onClose={onClose} wide>
      <div className="stack pad prose">
        <p>
          An AI assistant with access to your inbox (for example Claude with a Gmail or Outlook connector) can keep this board current
          on <strong>Monday, Wednesday and Friday</strong> and email the right people when a milestone drags.
        </p>
        <ol>
          <li><strong>Give it the instructions.</strong> Share the <a href="/ai-context.md" target="_blank" rel="noreferrer">AI context file</a> (or paste its contents) and ask it to follow it on a Mon/Wed/Fri schedule.</li>
          <li><strong>Give it the board.</strong> Export the current data and attach the file, or save it where the assistant can read and write it.</li>
          <li><strong>Bring its update back.</strong> It returns an updated JSON file. Import it here, and its changes show up marked <span className="tag tag--ai">AI update</span>.</li>
        </ol>
        <div className="row">
          <a className="btn" href="/ai-context.md" target="_blank" rel="noreferrer">Open AI context file</a>
          <button className="btn" onClick={onExport}>Export board (JSON)</button>
          <button className="btn btn--primary" onClick={onImport}>Import update…</button>
        </div>
        {importError && <p className="late small" role="alert">{importError}</p>}
        <p className="muted small">Import replaces what’s on this board with the file’s contents, so export first if you want a backup.</p>
      </div>
    </Dialog>
  );
}
