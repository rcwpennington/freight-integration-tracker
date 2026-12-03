// All data lives in this browser (localStorage). Export / Import moves it as JSON.
import { useEffect, useReducer } from 'react';
import { seedState } from './seed.js';
import { DEFAULT_PHASES, LIGHTS, setInfo, sortSets, uid } from './model.js';

const KEY = 'integration-board:v2';

// Bring saved data from earlier versions of this board up to date.
const OLD_PHASES = { intake: 'documents', 'bf-mapping': 'mapping', 'edi-testing': 'testing', 'doc-testing': 'testing', 'broker-training': 'training' };
export function normalize(state) {
  const oldDefaults = state.phases.some((p) => p.id in OLD_PHASES);
  const phases = oldDefaults ? DEFAULT_PHASES : state.phases;
  return {
    ...state,
    phases,
    items: state.items.map((it) => ({
      ...it,
      phase: OLD_PHASES[it.phase] ?? it.phase,
      sets: it.sets ?? (it.scope ?? []).map((id) => ({ id, status: 'Not started' })),
      documents: it.documents ?? [],
      contacts: it.contacts ?? [],
      activity: (it.activity ?? []).map((a) => (a.kind === 'phase' ? { ...a, kind: 'log' } : a)),
    })),
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.items) && Array.isArray(saved.phases)) return normalize(saved);
  } catch {
    /* fall through to sample data */
  }
  return seedState();
}

const entry = (state, kind, text) => ({ id: uid('a'), kind, at: new Date().toISOString(), by: state.me || 'Me', text });
const withLog = (state, it, text) => ({ ...it, activity: [...it.activity, entry(state, 'log', text)] });

function updateItem(state, id, fn) {
  return { ...state, items: state.items.map((it) => (it.id === id ? fn(it) : it)) };
}

function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      const it = { ...action.item, id: uid('i'), createdAt: new Date().toISOString(), activity: [entry(state, 'log', 'Created')] };
      return { ...state, items: [it, ...state.items] };
    }
    case 'update':
      return updateItem(state, action.id, (it) => ({ ...it, ...action.patch }));
    case 'move': {
      const names = Object.fromEntries(state.phases.map((p) => [p.id, p.name]));
      return updateItem(state, action.id, (it) =>
        it.phase === action.phase ? it : withLog(state, { ...it, phase: action.phase }, `Moved from ${names[it.phase] ?? it.phase} to ${names[action.phase]}`)
      );
    }
    case 'light':
      return updateItem(state, action.id, (it) => (it.light === action.light ? it : withLog(state, { ...it, light: action.light }, `Light set to ${LIGHTS[action.light]?.label ?? action.light}`)));
    case 'setStatus':
      return updateItem(state, action.id, (it) =>
        withLog(state, { ...it, sets: it.sets.map((s) => (s.id === action.setId ? { ...s, status: action.status } : s)) }, `${setInfo(action.setId).label} ${setInfo(action.setId).title}: ${action.status}`)
      );
    case 'toggleSet':
      return updateItem(state, action.id, (it) => {
        const on = it.sets.some((s) => s.id === action.setId);
        const sets = on ? it.sets.filter((s) => s.id !== action.setId) : sortSets([...it.sets, { id: action.setId, status: 'Not started' }]);
        const patch = { sets };
        if (action.setId === '3pp' && !on && !it.threePP) patch.threePP = action.threePP;
        return withLog(state, { ...it, ...patch }, `${setInfo(action.setId).label} ${on ? 'removed from' : 'added to'} scope`);
      });
    case 'docStatus':
      return updateItem(state, action.id, (it) => {
        const d = it.documents.find((x) => x.id === action.docId);
        return withLog(state, { ...it, documents: it.documents.map((x) => (x.id === action.docId ? { ...x, status: action.status } : x)) }, `${d?.name}: ${action.status}`);
      });
    case 'note':
      return updateItem(state, action.id, (it) => ({ ...it, activity: [...it.activity, entry(state, 'note', action.text)] }));
    case 'deleteNote':
      return updateItem(state, action.id, (it) => ({ ...it, activity: it.activity.filter((a) => a.id !== action.noteId) }));
    case 'remove':
      return { ...state, items: state.items.filter((it) => it.id !== action.id) };
    case 'phases': {
      // Items in a removed phase move to the first remaining one.
      const ids = new Set(action.phases.map((p) => p.id));
      const first = action.phases[0]?.id;
      return { ...state, phases: action.phases, items: state.items.map((it) => (ids.has(it.phase) ? it : { ...it, phase: first })) };
    }
    case 'me':
      return { ...state, me: action.me };
    case 'replace':
      return normalize(action.state);
    default:
      return state;
  }
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [state]);
  return [state, dispatch];
}

export const resetState = () => seedState();
