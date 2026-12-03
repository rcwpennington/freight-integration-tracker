import React, { useEffect, useState } from 'react';
import { LightPicker, TypeTag } from './bits.jsx';
import { TYPES, TYPE_IDS, WAITING_ON, SCOPE, PORTAL_CONNECTIONS, DOC_TYPES, DOC_STATUSES, THREE_PP_TEMPLATE, ago, shortDate } from '../lib/model.js';

// Side panel for one item: the few fields that matter, 3PP setup when it's in
// scope, and the activity history with a note box at the top.
export default function ItemPanel({ item, phases, dispatch, onClose }) {
  const [note, setNote] = useState('');
  const set = (patch) => dispatch({ type: 'update', id: item.id, patch });

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const toggleScope = (id) => {
    const on = item.scope.includes(id);
    const scope = on ? item.scope.filter((s) => s !== id) : [...item.scope, id];
    set({ scope, threePP: id === '3pp' && !on && !item.threePP ? THREE_PP_TEMPLATE() : item.threePP });
  };

  const saveNote = () => {
    if (!note.trim()) return;
    dispatch({ type: 'note', id: item.id, text: note.trim() });
    setNote('');
  };

  const phaseIdx = phases.findIndex((p) => p.id === item.phase);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="panel" role="dialog" aria-label={item.name}>
        <header className="panel-head">
          <div className="panel-tags">
            <TypeTag type={item.type} />
            {item.atlasRef && <span className="ref">{item.atlasRef}</span>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <input className="title-input" value={item.name} onChange={(e) => set({ name: e.target.value })} aria-label="Name" />

        {/* Phase stepper: where it is at a glance, click to move. */}
        <div className="stepper" role="group" aria-label="Phase">
          {phases.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`step ${i < phaseIdx ? 'past' : ''} ${i === phaseIdx ? 'current' : ''}`}
              onClick={() => dispatch({ type: 'move', id: item.id, phase: p.id })}
              title={`Move to ${p.name}`}
            >
              <span className="step-dot" />
              <span className="step-name">{p.name}</span>
            </button>
          ))}
        </div>

        <div className="quick-note">
          <textarea
            rows={2}
            placeholder="Add a note…  (Ctrl+Enter to save)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) saveNote();
            }}
          />
          <button type="button" className="btn primary" onClick={saveNote} disabled={!note.trim()}>
            Add note
          </button>
        </div>

        <div className="fields">
          <label>
            <span>Light</span>
            <LightPicker value={item.light} onChange={(light) => dispatch({ type: 'light', id: item.id, light })} />
          </label>
          <label>
            <span>Waiting on</span>
            <select value={item.waitingOn} onChange={(e) => set({ waitingOn: e.target.value })}>
              {WAITING_ON.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <label className="wide">
            <span>Next step</span>
            <input value={item.nextStep} onChange={(e) => set({ nextStep: e.target.value })} placeholder="What has to happen next" />
          </label>
          <label>
            <span>Type</span>
            <select value={item.type} onChange={(e) => set({ type: e.target.value })}>
              {TYPE_IDS.map((t) => (
                <option key={t} value={t}>
                  {TYPES[t].label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Partner</span>
            <input value={item.partner} onChange={(e) => set({ partner: e.target.value })} />
          </label>
          <label>
            <span>Atlas ticket</span>
            <input value={item.atlasRef} onChange={(e) => set({ atlasRef: e.target.value.toUpperCase() })} placeholder={`${TYPES[item.type].prefix}-000000`} />
          </label>
          <label>
            <span>Linked dev tickets</span>
            <input value={item.devRefs} onChange={(e) => set({ devRefs: e.target.value.toUpperCase() })} placeholder="DEV-000000, …" />
          </label>
          <label>
            <span>Owner</span>
            <input value={item.owner} onChange={(e) => set({ owner: e.target.value })} />
          </label>
          <label>
            <span>Go-live</span>
            <input type="date" value={item.goLive} onChange={(e) => set({ goLive: e.target.value })} />
          </label>
        </div>

        <div className="section">
          <h3>Scope</h3>
          <div className="scope-toggles">
            {SCOPE.map((s) => (
              <button key={s.id} type="button" className={`scope-btn ${item.scope.includes(s.id) ? 'on' : ''} ${s.id === '3pp' ? 'is-3pp' : ''}`} onClick={() => toggleScope(s.id)} title={s.title} aria-pressed={item.scope.includes(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {item.scope.includes('3pp') && item.threePP && <ThreePP value={item.threePP} onChange={(threePP) => set({ threePP })} />}

        <div className="section">
          <h3>Activity</h3>
          <ol className="activity">
            {[...item.activity].reverse().map((a) => (
              <li key={a.id} className={`act act-${a.kind}`}>
                <div className="act-meta">
                  <span>{a.by}</span>
                  <span className="faint" title={new Date(a.at).toLocaleString()}>
                    {shortDate(a.at)} · {ago(a.at)}
                  </span>
                  {a.kind === 'note' && (
                    <button type="button" className="link-btn" onClick={() => dispatch({ type: 'deleteNote', id: item.id, noteId: a.id })}>
                      delete
                    </button>
                  )}
                </div>
                <div className="act-text">{a.text}</div>
              </li>
            ))}
          </ol>
        </div>

        <footer className="panel-foot">
          <button
            type="button"
            className="btn danger-ghost"
            onClick={() => {
              if (confirm(`Delete "${item.name}"? This can't be undone.`)) {
                dispatch({ type: 'remove', id: item.id });
                onClose();
              }
            }}
          >
            Delete item
          </button>
        </footer>
      </aside>
    </>
  );
}

// 3PP: which portal, how files get there, the filename rule, document label
// mapping, and where each document type stands in testing.
function ThreePP({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const setDoc = (i, patch) => set({ docs: value.docs.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const unused = DOC_TYPES.filter((t) => !value.docs.some((d) => d.type === t));

  return (
    <div className="section threepp">
      <h3>
        3PP setup <span className="faint">third party portal, image documents</span>
      </h3>
      <div className="fields">
        <label>
          <span>Portal</span>
          <input value={value.portal} onChange={(e) => set({ portal: e.target.value })} placeholder="Customer's document portal" />
        </label>
        <label>
          <span>Connection</span>
          <select value={value.connection} onChange={(e) => set({ connection: e.target.value })}>
            {PORTAL_CONNECTIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="wide">
          <span>Filename rule</span>
          <input value={value.filename} onChange={(e) => set({ filename: e.target.value })} placeholder="e.g. {PO}_{DOCTYPE}.pdf" />
        </label>
        <label className="wide">
          <span>Document label mapping</span>
          <input value={value.labelMap} onChange={(e) => set({ labelMap: e.target.value })} placeholder="e.g. BOL → BL, POD → PD" />
        </label>
      </div>
      <p className="hint">Credentials don't belong here. Share them with Bitwarden Send.</p>
      <table className="docs">
        <thead>
          <tr>
            <th>Document</th>
            <th>Testing status</th>
            <th aria-label="Remove" />
          </tr>
        </thead>
        <tbody>
          {value.docs.map((d, i) => (
            <tr key={d.type}>
              <td>{d.type}</td>
              <td>
                <select className={`doc-status ds-${DOC_STATUSES.indexOf(d.status)}`} value={d.status} onChange={(e) => setDoc(i, { status: e.target.value })}>
                  {DOC_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </td>
              <td>
                <button type="button" className="link-btn" onClick={() => set({ docs: value.docs.filter((_, j) => j !== i) })}>
                  remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {unused.length > 0 && (
        <select className="add-doc" value="" onChange={(e) => e.target.value && set({ docs: [...value.docs, { type: e.target.value, status: 'Not sent' }] })}>
          <option value="">+ Add a document type</option>
          {unused.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      )}
    </div>
  );
}
