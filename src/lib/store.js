// All data lives in this browser (localStorage). Export / Import moves it as JSON.
import { useEffect, useReducer } from 'react';
import { seedState } from './seed.js';
import { uid } from './model.js';

const KEY = 'integration-board:v2';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.items) && Array.isArray(saved.phases)) return saved;
  } catch {
    /* fall through to sample data */
  }
  return seedState();
}

const entry = (state, kind, text) => ({ id: uid('a'), kind, at: new Date().toISOString(), by: state.me || 'Me', text });

function updateItem(state, id, fn) {
  return { ...state, items: state.items.map((it) => (it.id === id ? fn(it) : it)) };
}

function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      const it = { ...action.item, id: uid('i'), createdAt: new Date().toISOString(), activity: [entry(state, 'phase', 'Created')] };
      return { ...state, items: [it, ...state.items] };
    }
    case 'update':
      return updateItem(state, action.id, (it) => ({ ...it, ...action.patch }));
    case 'move': {
      const names = Object.fromEntries(state.phases.map((p) => [p.id, p.name]));
      return updateItem(state, action.id, (it) =>
        it.phase === action.phase
          ? it
          : { ...it, phase: action.phase, activity: [...it.activity, entry(state, 'phase', `Moved from ${names[it.phase] ?? it.phase} to ${names[action.phase]}`)] }
      );
    }
    case 'light':
      return updateItem(state, action.id, (it) =>
        it.light === action.light ? it : { ...it, light: action.light, activity: [...it.activity, entry(state, 'phase', `Light set to ${action.light}`)] }
      );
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
      return action.state;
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
