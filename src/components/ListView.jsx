import React, { useState } from 'react';
import { LightPicker, TypeTag, SetChips, QuickNote, Owner } from './bits.jsx';
import { ago, lastNote, LIGHT_IDS } from '../lib/model.js';

const SORTS = {
  phase: (phases) => (a, b) => phases.findIndex((p) => p.id === a.phase) - phases.findIndex((p) => p.id === b.phase),
  light: () => (a, b) => LIGHT_IDS.indexOf(b.light) - LIGHT_IDS.indexOf(a.light),
  name: () => (a, b) => a.name.localeCompare(b.name),
  owner: () => (a, b) => (a.owner || '').localeCompare(b.owner || ''),
  updated: () => (a, b) => (lastAt(b) || '').localeCompare(lastAt(a) || ''),
};
const lastAt = (it) => it.activity[it.activity.length - 1]?.at;

// Every item in one table. Phase and light change right in the row.
export default function ListView({ phases, items, dispatch, onOpen, owner, onOwner }) {
  const [sort, setSort] = useState('phase');
  const rows = [...items].sort(SORTS[sort](phases));

  const Th = ({ id, children }) => (
    <th>
      <button type="button" className={`th-btn ${sort === id ? 'on' : ''}`} onClick={() => setSort(id)}>
        {children}
        {sort === id && ' ↓'}
      </button>
    </th>
  );

  return (
    <div className="list-wrap">
      <table className="list">
        <thead>
          <tr>
            <Th id="light">Light</Th>
            <Th id="name">Item</Th>
            <Th id="phase">Phase</Th>
            <Th id="owner">Owner</Th>
            <th>Transaction sets</th>
            <th>Waiting on</th>
            <th>Next step</th>
            <Th id="updated">Last note</Th>
            <th aria-label="Quick note" />
          </tr>
        </thead>
        <tbody>
          {rows.map((it) => {
            const last = lastNote(it);
            return (
              <tr key={it.id} onClick={() => onOpen(it.id)} className={`row-${it.light}`}>
                <td>
                  <LightPicker value={it.light} onChange={(light) => dispatch({ type: 'light', id: it.id, light })} />
                </td>
                <td>
                  <div className="row-name">{it.name}</div>
                  <div className="row-sub">
                    <TypeTag type={it.type} />
                    {it.atlasRef && <span className="ref">{it.atlasRef}</span>}
                  </div>
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <select className="inline-select" value={it.phase} onChange={(e) => dispatch({ type: 'move', id: it.id, phase: e.target.value })} aria-label="Phase">
                    {phases.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <Owner name={it.owner} onFilter={onOwner} active={owner === (it.owner || 'Unassigned')} />
                </td>
                <td>
                  <SetChips sets={it.sets} onCycle={(setId, status) => dispatch({ type: 'setStatus', id: it.id, setId, status })} />
                </td>
                <td className={it.waitingOn === 'Nobody' ? 'faint' : ''}>{it.waitingOn === 'Nobody' ? '—' : it.waitingOn}</td>
                <td className="next-cell">{it.nextStep || <span className="faint">—</span>}</td>
                <td className="note-cell">{last ? <span title={last.text}>{ago(last.at)}: {last.text}</span> : <span className="faint">—</span>}</td>
                <td>
                  <QuickNote item={it} onSave={(text) => dispatch({ type: 'note', id: it.id, text })} />
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={9} className="empty-col">
                Nothing matches these filters
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
