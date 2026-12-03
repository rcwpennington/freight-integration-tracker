// The board's vocabulary. Kept small on purpose: a phase, a light, who has the
// ball, where each transaction set stands, and notes. No milestone plans.

// Phases are the board's columns. Rename, add or remove them in Settings.
export const DEFAULT_PHASES = [
  { id: 'documents', name: 'Documents' },
  { id: 'mapping', name: 'BitFreighter mapping' },
  { id: 'testing', name: 'Testing' },
  { id: 'training', name: 'Broker training' },
  { id: 'deployment', name: 'Deployment' },
  { id: 'hypercare', name: 'Hypercare' },
  { id: 'live', name: 'Live' },
];

// What kind of Atlas record the item is.
export const TYPES = {
  project: { label: 'Project', prefix: 'PRJ' },
  workstream: { label: 'Workstream', prefix: 'WKS' },
  incident: { label: 'INC', prefix: 'INC' },
};
export const TYPE_IDS = Object.keys(TYPES);

// A traffic light, set by hand.
export const LIGHTS = {
  green: { label: 'On track' },
  yellow: { label: 'At risk' },
  red: { label: 'Escalate' },
};
export const LIGHT_IDS = Object.keys(LIGHTS);

// Who has the next move.
export const WAITING_ON = ['IEL', 'BitFreighter', 'Partner', 'Dev team', 'Nobody'];

// Transaction sets an item can cover: the X12 sets plus 3PP (third party portal:
// sending load image documents such as BOLs and PODs to the customer's portal).
export const SETS = [
  { id: '204', label: '204', title: 'Load tender', note: 'Shipper → broker' },
  { id: '990', label: '990', title: 'Tender response', note: 'Accept or decline the 204' },
  { id: '997', label: '997', title: 'Functional acknowledgment', note: 'Confirms each file arrived' },
  { id: '214', label: '214', title: 'Shipment status', note: 'Pickup, in transit, delivered' },
  { id: '210', label: '210', title: 'Freight invoice', note: 'Billing for the load' },
  { id: '3pp', label: '3PP', title: 'Third party portal', note: 'Image documents (BOL, POD…) sent to the customer\'s portal' },
];
export const SET_IDS = SETS.map((s) => s.id);
export const setInfo = (id) => SETS.find((s) => s.id === id) ?? { id, label: id, title: id };
export const sortSets = (sets) => [...sets].sort((a, b) => SET_IDS.indexOf(a.id) - SET_IDS.indexOf(b.id));

// Each set in scope is one of these. Clicking a set's chip moves it to the next.
export const SET_STATUSES = ['Not started', 'Started', 'Finished'];
export const nextSetStatus = (s) => SET_STATUSES[(SET_STATUSES.indexOf(s) + 1) % SET_STATUSES.length];
export const setStatusClass = (s) => ['ss-0', 'ss-1', 'ss-2'][SET_STATUSES.indexOf(s)] ?? 'ss-0';

// Documents to gather from the partner.
export const DOC_STATUSES = ['Needed', 'Requested', 'Received', 'Approved'];
export const DOC_TEMPLATE = [
  'EDI implementation guide',
  'Connection details (AS2/SFTP/VAN)',
  'ISA/GS IDs & qualifiers (test + prod)',
  'Contact & escalation list',
  'Partner sign-off (go-live approval)',
];

// 3PP setup details.
export const PORTAL_CONNECTIONS = ['SFTP', 'API', 'Portal upload'];
export const PORTAL_DOC_TYPES = ['BOL', 'POD', 'Lumper receipt', 'Customer invoice PDF', 'Weight ticket', 'Other'];
export const PORTAL_DOC_STATUSES = ['Not sent', 'Sent', 'Confirmed by partner', 'Rejected'];
export const THREE_PP_TEMPLATE = () => ({
  portal: '',
  connection: 'SFTP',
  filename: '',
  labelMap: '',
  docs: [
    { type: 'BOL', status: 'Not sent' },
    { type: 'POD', status: 'Not sent' },
  ],
});

// ---------- Dates ----------
export function daysSince(iso) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}
export function ago(iso) {
  const d = daysSince(iso);
  if (d === null) return '';
  if (d <= 0) {
    const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
    return h <= 0 ? 'just now' : `${h}h ago`;
  }
  return d === 1 ? 'yesterday' : `${d}d ago`;
}
export function shortDate(s) {
  if (!s) return '';
  return new Date(s.length === 10 ? `${s}T12:00:00` : s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const uid = (p = 'x') => `${p}${Math.random().toString(36).slice(2, 9)}`;

// The newest note, for cards, rows and the quick-note box.
export const lastNote = (item) => [...item.activity].reverse().find((a) => a.kind === 'note');
