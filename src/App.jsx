import React, { useMemo, useState } from 'react';
import { useStore, resetState } from './lib/store.js';
import { TYPES, TYPE_IDS, LIGHTS, LIGHT_IDS, WAITING_ON } from './lib/model.js';
import Board from './components/Board.jsx';
import ListView from './components/ListView.jsx';
import ItemPanel from './components/ItemPanel.jsx';
import { NewItemDialog, SettingsDialog } from './components/Dialogs.jsx';
import { Light } from './components/bits.jsx';

const readView = () => {
  try {
    return localStorage.getItem('integration-board:view') || 'board';
  } catch {
    return 'board';
  }
};

// A link like #WKS-100107 (or #WKS-100107/Documents) opens that item.
const readHash = () => {
  if (typeof window === 'undefined') return {};
  const [ref, tab] = decodeURIComponent(window.location.hash.slice(1)).split('/');
  return { ref, tab };
};
const findByRef = (items, ref) => ref && items.find((it) => it.atlasRef === ref || it.id === ref);

export default function App() {
  const [state, dispatch] = useStore();
  const [view, setViewState] = useState(readView);
  const [link] = useState(readHash);
  const [openId, setOpenIdState] = useState(() => findByRef(state.items, link.ref)?.id ?? null);
  const setOpenId = (id) => {
    setOpenIdState(id);
    const it = id && state.items.find((x) => x.id === id);
    history.replaceState(null, '', it ? `#${encodeURIComponent(it.atlasRef || it.id)}` : window.location.pathname + window.location.search);
  };
  const [dialog, setDialog] = useState(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [light, setLight] = useState('all');
  const [waiting, setWaiting] = useState('all');
  const [owner, setOwner] = useState('all');
  const toggleOwner = (name) => setOwner((cur) => (cur === name ? 'all' : name));
  const [only3pp, setOnly3pp] = useState(false);

  const setView = (v) => {
    setViewState(v);
    try {
      localStorage.setItem('integration-board:view', v);
    } catch {
      /* not saved; fine */
    }
  };

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.items.filter(
      (it) =>
        (type === 'all' || it.type === type) &&
        (light === 'all' || it.light === light) &&
        (waiting === 'all' || it.waitingOn === waiting) &&
        (owner === 'all' || (it.owner || 'Unassigned') === owner) &&
        (!only3pp || it.sets.some((s) => s.id === '3pp')) &&
        (!needle || [it.name, it.partner, it.owner, it.atlasRef, it.devRefs, it.nextStep].join(' ').toLowerCase().includes(needle))
    );
  }, [state.items, q, type, light, waiting, owner, only3pp]);

  // Everyone who owns something, with you first.
  const owners = useMemo(() => {
    const names = [...new Set(state.items.map((it) => it.owner || 'Unassigned'))].sort((a, b) => a.localeCompare(b));
    const me = state.me || 'Me';
    return names.includes(me) ? [me, ...names.filter((n) => n !== me)] : names;
  }, [state.items, state.me]);

  const totals = useMemo(() => {
    const t = { green: 0, yellow: 0, red: 0 };
    state.items.forEach((it) => t[it.light]++);
    return t;
  }, [state.items]);

  const open = state.items.find((it) => it.id === openId);
  const filtered = type !== 'all' || light !== 'all' || waiting !== 'all' || owner !== 'all' || only3pp || q;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">⇄</span>
          <div>
            <h1>EDI Integration Board</h1>
            <div className="faint small">Projects, workstreams and INCs by phase</div>
          </div>
        </div>
        <div className="summary" aria-label="Lights summary">
          {LIGHT_IDS.map((l) => (
            <button key={l} type="button" className={`sum ${light === l ? 'on' : ''}`} onClick={() => setLight(light === l ? 'all' : l)} title={`Show only ${LIGHTS[l].label.toLowerCase()}`}>
              <Light value={l} /> <b>{totals[l]}</b> <span className="faint">{LIGHTS[l].label}</span>
            </button>
          ))}
        </div>
        <div className="top-actions">
          <button type="button" className="btn ghost" onClick={() => setDialog('settings')}>
            Settings
          </button>
          <button type="button" className="btn primary" onClick={() => setDialog('new')}>
            + New item
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="seg" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={view === 'board'} className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>
            Board
          </button>
          <button type="button" role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>
            List
          </button>
        </div>
        <input className="search" type="search" placeholder="Search name, partner, ticket…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
          <option value="all">All types</option>
          {TYPE_IDS.map((t) => (
            <option key={t} value={t}>
              {TYPES[t].label}s
            </option>
          ))}
        </select>
        <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Owner">
          <option value="all">All owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {o === (state.me || 'Me') ? `${o} (you)` : o}
            </option>
          ))}
        </select>
        <select value={waiting} onChange={(e) => setWaiting(e.target.value)} aria-label="Waiting on">
          <option value="all">Waiting on anyone</option>
          {WAITING_ON.map((w) => (
            <option key={w} value={w}>
              Waiting on {w}
            </option>
          ))}
        </select>
        <label className="check">
          <input type="checkbox" checked={only3pp} onChange={(e) => setOnly3pp(e.target.checked)} /> 3PP only
        </label>
        {filtered && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setQ('');
              setType('all');
              setLight('all');
              setWaiting('all');
              setOwner('all');
              setOnly3pp(false);
            }}
          >
            Clear filters
          </button>
        )}
        <span className="spacer" />
        <span className="faint small">
          {items.length} of {state.items.length}
        </span>
      </div>

      <main className="main">
        {view === 'board' ? (
          <Board phases={state.phases} items={items} dispatch={dispatch} onOpen={setOpenId} owner={owner} onOwner={toggleOwner} />
        ) : (
          <ListView phases={state.phases} items={items} dispatch={dispatch} onOpen={setOpenId} owner={owner} onOwner={toggleOwner} />
        )}
      </main>

      {open && <ItemPanel key={open.id} item={open} phases={state.phases} dispatch={dispatch} onClose={() => setOpenId(null)} initialTab={open.id === findByRef(state.items, link.ref)?.id && link.tab ? link.tab : 'Overview'} />}
      {dialog === 'new' && <NewItemDialog phases={state.phases} me={state.me} owners={owners} onAdd={(item) => dispatch({ type: 'add', item })} onClose={() => setDialog(null)} />}
      {dialog === 'settings' && <SettingsDialog state={state} dispatch={dispatch} onClose={() => setDialog(null)} onReset={() => dispatch({ type: 'replace', state: resetState() })} />}
    </div>
  );
}
