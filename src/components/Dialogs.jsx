import React, { useState } from 'react';
import { TYPES, TYPE_IDS, SETS, WAITING_ON, DOC_TEMPLATE, THREE_PP_TEMPLATE, uid } from '../lib/model.js';

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function NewItemDialog({ phases, me, owners = [], onAdd, onClose }) {
  const [f, setF] = useState({ name: '', partner: '', type: 'workstream', phase: phases[0]?.id, scope: [], atlasRef: '', waitingOn: 'Nobody', nextStep: '', owner: me || 'Me' });
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const toggle = (id) => set({ scope: f.scope.includes(id) ? f.scope.filter((s) => s !== id) : [...f.scope, id] });

  const submit = (e) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    const { scope, ...rest } = f;
    onAdd({
      ...rest,
      name: f.name.trim(),
      owner: f.owner.trim() || me,
      light: 'green',
      devRefs: '',
      goLive: '',
      sets: SETS.filter((s) => scope.includes(s.id)).map((s) => ({ id: s.id, status: 'Not started' })),
      threePP: scope.includes('3pp') ? THREE_PP_TEMPLATE() : null,
      documents: f.type === 'incident' ? [] : DOC_TEMPLATE.map((name) => ({ id: uid('d'), name, status: 'Needed', link: '' })),
      contacts: [],
    });
    onClose();
  };

  return (
    <Modal title="New item" onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>
          <span>Name</span>
          <input autoFocus required value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Acme: 204/214 + 3PP" />
        </label>
        <div className="form-row">
          <label>
            <span>Type</span>
            <select value={f.type} onChange={(e) => set({ type: e.target.value })}>
              {TYPE_IDS.map((t) => (
                <option key={t} value={t}>
                  {TYPES[t].label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Atlas ticket</span>
            <input value={f.atlasRef} onChange={(e) => set({ atlasRef: e.target.value.toUpperCase() })} placeholder={`${TYPES[f.type].prefix}-000000`} />
          </label>
        </div>
        <div className="form-row three">
          <label>
            <span>Partner</span>
            <input value={f.partner} onChange={(e) => set({ partner: e.target.value })} />
          </label>
          <label>
            <span>Owner</span>
            <input list="owner-options" value={f.owner} onChange={(e) => set({ owner: e.target.value })} />
            <datalist id="owner-options">
              {owners.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </label>
          <label>
            <span>Phase</span>
            <select value={f.phase} onChange={(e) => set({ phase: e.target.value })}>
              {phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <span className="label">Transaction sets in scope</span>
          <div className="scope-toggles">
            {SETS.map((s) => (
              <button key={s.id} type="button" className={`scope-btn ${f.scope.includes(s.id) ? 'on' : ''} ${s.id === '3pp' ? 'is-3pp' : ''}`} onClick={() => toggle(s.id)} title={s.title} aria-pressed={f.scope.includes(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="form-row">
          <label>
            <span>Waiting on</span>
            <select value={f.waitingOn} onChange={(e) => set({ waitingOn: e.target.value })}>
              {WAITING_ON.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Next step</span>
            <input value={f.nextStep} onChange={(e) => set({ nextStep: e.target.value })} />
          </label>
        </div>
        <footer className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Add item
          </button>
        </footer>
      </form>
    </Modal>
  );
}

// Rename, reorder, add or remove phases; set your name for notes; move data in and out.
export function SettingsDialog({ state, dispatch, onClose, onReset }) {
  const [phases, setPhases] = useState(state.phases);
  const [me, setMe] = useState(state.me || 'Me');
  const counts = Object.fromEntries(state.phases.map((p) => [p.id, state.items.filter((i) => i.phase === p.id).length]));

  const move = (i, d) => {
    const next = [...phases];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setPhases(next);
  };

  const save = () => {
    const clean = phases.map((p) => ({ ...p, name: p.name.trim() || 'Untitled' }));
    dispatch({ type: 'phases', phases: clean });
    dispatch({ type: 'me', me: me.trim() || 'Me' });
    onClose();
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `integration-board-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = (file) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!Array.isArray(data.items) || !Array.isArray(data.phases)) throw new Error('not a board file');
        dispatch({ type: 'replace', state: data });
        onClose();
      } catch (err) {
        alert(`That file couldn't be imported: ${err.message}`);
      }
    };
    r.readAsText(file);
  };

  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="form">
        <label>
          <span>Your name (shown on notes)</span>
          <input value={me} onChange={(e) => setMe(e.target.value)} />
        </label>

        <div>
          <span className="label">Phases (board columns, left to right)</span>
          <ul className="phase-list">
            {phases.map((p, i) => (
              <li key={p.id}>
                <input value={p.name} onChange={(e) => setPhases(phases.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} aria-label={`Phase ${i + 1} name`} />
                <span className="faint small">{counts[p.id] ?? 0}</span>
                <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                  ↑
                </button>
                <button type="button" className="icon-btn" disabled={i === phases.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                  ↓
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={phases.length === 1}
                  onClick={() => setPhases(phases.filter((x) => x.id !== p.id))}
                  aria-label="Remove phase"
                  title={counts[p.id] ? `Its ${counts[p.id]} item(s) move to the first phase` : 'Remove'}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn ghost" onClick={() => setPhases([...phases, { id: uid('p'), name: 'New phase' }])}>
            + Add phase
          </button>
        </div>

        <div>
          <span className="label">Data</span>
          <p className="hint">Everything is saved in this browser only. Export to back it up or hand it to someone else.</p>
          <div className="btn-row">
            <button type="button" className="btn ghost" onClick={exportJson}>
              Export JSON
            </button>
            <label className="btn ghost file-btn">
              Import JSON
              <input type="file" accept="application/json,.json" onChange={(e) => e.target.files[0] && importJson(e.target.files[0])} />
            </label>
            <button
              type="button"
              className="btn danger-ghost"
              onClick={() => {
                if (confirm('Replace everything with the sample data?')) {
                  onReset();
                  onClose();
                }
              }}
            >
              Reset to sample data
            </button>
          </div>
        </div>

        <footer className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn primary" onClick={save}>
            Save
          </button>
        </footer>
      </div>
    </Modal>
  );
}
