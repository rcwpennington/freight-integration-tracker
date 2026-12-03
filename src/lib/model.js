// The board's vocabulary. Kept deliberately small: a phase, a light, who has the
// ball, and notes. No milestone plans and no "in dev / in progress" statuses.

// Phases are the board's columns. They can be renamed, added or removed in Settings;
// these are the starting set.
export const DEFAULT_PHASES = [
  { id: 'intake', name: 'Intake & specs' },
  { id: 'bf-mapping', name: 'BitFreighter mapping' },
  { id: 'edi-testing', name: 'EDI testing' },
  { id: 'doc-testing', name: 'Document testing' },
  { id: 'broker-training', name: 'Broker training' },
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
  yellow: { label: 'Watch' },
  red: { label: 'Blocked' },
};
export const LIGHT_IDS = Object.keys(LIGHTS);

// Who has the next move.
export const WAITING_ON = ['IEL', 'BitFreighter', 'Partner', 'Dev team', 'Nobody'];

// What an item covers: the X12 sets plus 3PP (third party portal: sending load
// image documents such as BOLs and PODs to the customer's portal).
export const SCOPE = [
  { id: '204', label: '204', title: 'Load tender' },
  { id: '990', label: '990', title: 'Tender response' },
  { id: '997', label: '997', title: 'Functional acknowledgment' },
  { id: '214', label: '214', title: 'Shipment status' },
  { id: '210', label: '210', title: 'Freight invoice' },
  { id: '3pp', label: '3PP', title: 'Third party portal: image documents sent to the customer\'s portal' },
];
export const scopeLabel = (id) => SCOPE.find((s) => s.id === id)?.label ?? id;

// 3PP setup details.
export const PORTAL_CONNECTIONS = ['SFTP', 'API', 'Portal upload'];
export const DOC_TYPES = ['BOL', 'POD', 'Lumper receipt', 'Customer invoice PDF', 'Weight ticket', 'Other'];
export const DOC_STATUSES = ['Not sent', 'Sent', 'Confirmed by partner', 'Rejected'];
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
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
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

// The newest note, for showing on cards and rows.
export const lastNote = (item) => [...item.activity].reverse().find((a) => a.kind === 'note');
