import React, { useEffect, useState } from 'react';
import { LightPicker, TypeTag, SetChips } from './bits.jsx';
import {
  TYPES, TYPE_IDS, WAITING_ON, SETS, SET_STATUSES, setStatusClass, DOC_STATUSES,
  PORTAL_CONNECTIONS, PORTAL_DOC_TYPES, PORTAL_DOC_STATUSES, THREE_PP_TEMPLATE, ago, shortDate, uid,
} from '../lib/model.js';

const TABS = ['Overview', 'Transaction sets', 'Documents', 'Contacts', 'Activity'];

// The drill-in for one item. The phase stepper and light sit above the tabs so
// they're always visible. Overview has a note box and the last few updates.
export default function ItemPanel({ item, phases, dispatch, onClose, initialTab = 'Overview' }) {
  const [tab, setTab] = useState(initialTab);
  const set = (patch) => dispatch({ type: 'update', id: item.id, patch });

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const phaseIdx = phases.findIndex((p) => p.id === item.phase);
  const docsDone = item.documents.filter((d) => d.status === 'Received' || d.status === 'Approved').length;
  const setsDone = item.sets.filter((s) => s.status === 'Finished').length;

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="panel" role="dialog" aria-modal="true" aria-label={item.name}>
        <header className="panel-head">
          <div className="panel-title">
            <div className="panel-tags">
              <TypeTag type={item.type} />
              {item.atlasRef && <span className="ref">{item.atlasRef}</span>}
              {item.partner && <span className="faint small">· {item.partner}</span>}
            </div>
            <input className="title-input" value={item.name} onChange={(e) => set({ name: e.target.value })} aria-label="Name" />
          </div>
          <LightPicker withLabels value={item.light} onChange={(light) => dispatch({ type: 'light', id: item.id, light })} />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <ol className="stepper" aria-label="Phase" style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}>
          {phases.map((p, i) => (
            <li key={p.id} className={`step ${i < phaseIdx ? 'past' : ''} ${i === phaseIdx ? 'current' : ''}`}>
              <button type="button" onClick={() => dispatch({ type: 'move', id: item.id, phase: p.id })} title={`Move to ${p.name}`} aria-current={i === phaseIdx ? 'step' : undefined}>
                <span className="step-dot">{i < phaseIdx ? '✓' : i + 1}</span>
                <span className="step-name">{p.name}</span>
              </button>
            </li>
          ))}
        </ol>

        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={`tab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
              {t}
              {t === 'Transaction sets' && item.sets.length > 0 && <span className="tab-count">{setsDone}/{item.sets.length}</span>}
              {t === 'Documents' && item.documents.length > 0 && <span className="tab-count">{docsDone}/{item.documents.length}</span>}
              {t === 'Contacts' && item.contacts.length > 0 && <span className="tab-count">{item.contacts.length}</span>}
            </button>
          ))}
        </nav>

        <div className="panel-body">
          {tab === 'Overview' && <Overview item={item} set={set} dispatch={dispatch} goTo={setTab} />}
          {tab === 'Transaction sets' && <SetsTab item={item} set={set} dispatch={dispatch} />}
          {tab === 'Documents' && <DocumentsTab item={item} set={set} dispatch={dispatch} />}
          {tab === 'Contacts' && <ContactsTab item={item} set={set} />}
          {tab === 'Activity' && <ActivityTab item={item} dispatch={dispatch} />}
          <div className="danger-zone">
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
          </div>
        </div>
      </aside>
    </div>
  );
}

function NoteBox({ item, dispatch, rows = 2 }) {
  const [note, setNote] = useState('');
  const save = () => {
    if (!note.trim()) return;
    dispatch({ type: 'note', id: item.id, text: note.trim() });
    setNote('');
  };
  return (
    <div className="quick-note">
      <textarea
        rows={rows}
        placeholder="Add a note: what happened, what's next, who owes what…  (Ctrl+Enter to save)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save();
        }}
        aria-label="Note"
      />
      <button type="button" className="btn primary" onClick={save} disabled={!note.trim()}>
        Add note
      </button>
    </div>
  );
}

function Feed({ entries, dispatch, itemId }) {
  if (entries.length === 0) return <p className="faint">No activity yet.</p>;
  return (
    <ol className="activity">
      {entries.map((a) => (
        <li key={a.id} className={`act act-${a.kind}`}>
          <div className="act-meta">
            <span>{a.by}</span>
            <span className="faint" title={new Date(a.at).toLocaleString()}>
              {shortDate(a.at)} · {ago(a.at)}
            </span>
            {a.kind === 'note' && dispatch && (
              <button type="button" className="link-btn" onClick={() => dispatch({ type: 'deleteNote', id: itemId, noteId: a.id })}>
                delete
              </button>
            )}
          </div>
          <div className="act-text">{a.text}</div>
        </li>
      ))}
    </ol>
  );
}

function Overview({ item, set, dispatch, goTo }) {
  const recent = [...item.activity].reverse().slice(0, 3);
  return (
    <div className="stack">
      <NoteBox item={item} dispatch={dispatch} />

      <section>
        <div className="section-head">
          <h3>Latest updates</h3>
          {item.activity.length > 3 && (
            <button type="button" className="link-btn" onClick={() => goTo('Activity')}>
              See all {item.activity.length}
            </button>
          )}
        </div>
        <Feed entries={recent} />
      </section>

      <section>
        <div className="section-head">
          <h3>Transaction sets</h3>
          <button type="button" className="link-btn" onClick={() => goTo('Transaction sets')}>
            Edit scope
          </button>
        </div>
        {item.sets.length ? (
          <>
            <SetChips sets={item.sets} onCycle={(setId, status) => dispatch({ type: 'setStatus', id: item.id, setId, status })} />
            <p className="hint">Click a set to move it along: Not started → Started → Finished.</p>
          </>
        ) : (
          <p className="faint">None in scope yet.</p>
        )}
      </section>

      <div className="fields">
        <label>
          <span>Waiting on</span>
          <select value={item.waitingOn} onChange={(e) => set({ waitingOn: e.target.value })}>
            {WAITING_ON.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Go-live</span>
          <input type="date" value={item.goLive} onChange={(e) => set({ goLive: e.target.value })} />
        </label>
        <label className="wide">
          <span>Next step</span>
          <input value={item.nextStep} onChange={(e) => set({ nextStep: e.target.value })} placeholder="What has to happen next" />
        </label>
        <label>
          <span>Partner</span>
          <input value={item.partner} onChange={(e) => set({ partner: e.target.value })} />
        </label>
        <label>
          <span>Owner</span>
          <input value={item.owner} onChange={(e) => set({ owner: e.target.value })} />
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
          <span>Atlas ticket</span>
          <input value={item.atlasRef} onChange={(e) => set({ atlasRef: e.target.value.toUpperCase() })} placeholder={`${TYPES[item.type].prefix}-000000`} />
        </label>
        <label className="wide">
          <span>Linked dev tickets</span>
          <input value={item.devRefs} onChange={(e) => set({ devRefs: e.target.value.toUpperCase() })} placeholder="DEV-000000, …" />
        </label>
      </div>
    </div>
  );
}

function SetsTab({ item, set, dispatch }) {
  const has = (id) => item.sets.find((s) => s.id === id);
  return (
    <div className="stack">
      <p className="hint">Tick the sets in scope, then set where each one stands.</p>
      <ul className="setgrid">
        {SETS.map((info) => {
          const s = has(info.id);
          return (
            <li key={info.id} className={`setrow ${s ? '' : 'out'} ${info.id === '3pp' ? 'row-3pp' : ''}`}>
              <div className="setrow-name">
                <span className={`setrow-id ${s ? setStatusClass(s.status) : ''}`}>{info.label}</span>
                <span className="grow">
                  <strong>{info.title}</strong>
                  <span className="faint small"> {info.note}</span>
                </span>
                <label className="check small">
                  <input type="checkbox" checked={!!s} onChange={() => dispatch({ type: 'toggleSet', id: item.id, setId: info.id, threePP: THREE_PP_TEMPLATE() })} /> In scope
                </label>
              </div>
              {s && (
                <div className="seg3" role="radiogroup" aria-label={`${info.label} status`}>
                  {SET_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      role="radio"
                      aria-checked={s.status === st}
                      className={s.status === st ? `on ${setStatusClass(st)}` : ''}
                      onClick={() => s.status !== st && dispatch({ type: 'setStatus', id: item.id, setId: info.id, status: st })}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
              {s && info.id === '3pp' && item.threePP && <ThreePP value={item.threePP} onChange={(threePP) => set({ threePP })} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// 3PP: which portal, how files get there, the filename rule, document label
// mapping, and where each document type stands in testing.
function ThreePP({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const setDoc = (i, patch) => set({ docs: value.docs.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const unused = PORTAL_DOC_TYPES.filter((t) => !value.docs.some((d) => d.type === t));

  return (
    <div className="threepp">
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
            <th>Image document</th>
            <th>Testing status</th>
            <th aria-label="Remove" />
          </tr>
        </thead>
        <tbody>
          {value.docs.map((d, i) => (
            <tr key={d.type}>
              <td>{d.type}</td>
              <td>
                <select className={`doc-status pds-${PORTAL_DOC_STATUSES.indexOf(d.status)}`} value={d.status} onChange={(e) => setDoc(i, { status: e.target.value })}>
                  {PORTAL_DOC_STATUSES.map((s) => (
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
          <option value="">+ Add an image document type</option>
          {unused.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      )}
    </div>
  );
}

function DocumentsTab({ item, set, dispatch }) {
  const [name, setName] = useState('');
  const change = (d, patch) => set({ documents: item.documents.map((x) => (x.id === d.id ? { ...x, ...patch } : x)) });
  return (
    <div className="stack">
      <p className="hint">Paperwork to gather from the partner. Needed → Requested → Received → Approved.</p>
      <ul className="doclist">
        {item.documents.map((d) => (
          <li key={d.id} className="docrow">
            <span className={`docdot dd-${DOC_STATUSES.indexOf(d.status)}`} aria-hidden="true" />
            <span className="grow">{d.name}</span>
            <input className="doc-link" placeholder="Link (SharePoint, Drive…)" value={d.link} onChange={(e) => change(d, { link: e.target.value })} aria-label={`Link for ${d.name}`} />
            {d.link && /^https?:\/\//.test(d.link) && (
              <a className="small" href={d.link} target="_blank" rel="noreferrer">
                Open
              </a>
            )}
            <select value={d.status} onChange={(e) => dispatch({ type: 'docStatus', id: item.id, docId: d.id, status: e.target.value })} aria-label={`Status for ${d.name}`}>
              {DOC_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button type="button" className="icon-btn" aria-label={`Remove ${d.name}`} onClick={() => set({ documents: item.documents.filter((x) => x.id !== d.id) })}>
              ✕
            </button>
          </li>
        ))}
        {item.documents.length === 0 && <li className="faint">No documents listed.</li>}
      </ul>
      <form
        className="addrow"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          set({ documents: [...item.documents, { id: uid('d'), name: name.trim(), status: 'Needed', link: '' }] });
          setName('');
        }}
      >
        <input placeholder="Add a document to gather…" value={name} onChange={(e) => setName(e.target.value)} aria-label="Document name" />
        <button type="submit" className="btn ghost">
          Add
        </button>
      </form>
    </div>
  );
}

function ContactsTab({ item, set }) {
  const change = (c, patch) => set({ contacts: item.contacts.map((x) => (x.id === c.id ? { ...x, ...patch } : x)) });
  return (
    <div className="stack">
      <ul className="contacts">
        {item.contacts.map((c) => (
          <li key={c.id} className="contact">
            <input value={c.name} placeholder="Name" onChange={(e) => change(c, { name: e.target.value })} aria-label="Name" />
            <input value={c.role} placeholder="Role" onChange={(e) => change(c, { role: e.target.value })} aria-label="Role" />
            <input value={c.company} placeholder="Company" onChange={(e) => change(c, { company: e.target.value })} aria-label="Company" />
            <input type="email" value={c.email} placeholder="Email" onChange={(e) => change(c, { email: e.target.value })} aria-label="Email" />
            <label className="check small" title="Who to contact when this needs escalating">
              <input type="checkbox" checked={c.escalate} onChange={(e) => change(c, { escalate: e.target.checked })} /> Escalation
            </label>
            <button type="button" className="icon-btn" aria-label={`Remove ${c.name || 'contact'}`} onClick={() => set({ contacts: item.contacts.filter((x) => x.id !== c.id) })}>
              ✕
            </button>
          </li>
        ))}
        {item.contacts.length === 0 && <li className="faint">No contacts yet.</li>}
      </ul>
      <button type="button" className="btn ghost" onClick={() => set({ contacts: [...item.contacts, { id: uid('c'), name: '', role: '', company: '', email: '', escalate: false }] })}>
        + Add contact
      </button>
    </div>
  );
}

function ActivityTab({ item, dispatch }) {
  return (
    <div className="stack">
      <NoteBox item={item} dispatch={dispatch} rows={3} />
      <Feed entries={[...item.activity].reverse()} dispatch={dispatch} itemId={item.id} />
    </div>
  );
}
