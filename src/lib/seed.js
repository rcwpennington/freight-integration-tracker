// Sample items so the board isn't empty on first open. All partners, people,
// emails and ticket numbers here are made up.
import { DEFAULT_PHASES, DOC_TEMPLATE, uid } from './model.js';

const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString();
const note = (h, text, by = 'Me') => ({ id: uid('a'), kind: 'note', at: hoursAgo(h), by, text });
const log = (h, text) => ({ id: uid('a'), kind: 'log', at: hoursAgo(h), by: 'Me', text });

// sets: { '204': 'Finished', '214': 'Started', ... }
const sets = (o) => Object.entries(o).map(([id, status]) => ({ id, status }));
// docs: how far along the paperwork is. 'all' approved, or a count of approved ones.
const docs = (approved = DOC_TEMPLATE.length, nextStatus = 'Requested') =>
  DOC_TEMPLATE.map((name, i) => ({ id: uid('d'), name, status: i < approved ? 'Approved' : i === approved ? nextStatus : 'Needed', link: '' }));
const contact = (name, role, company, escalate = false) => ({
  id: uid('c'),
  name,
  role,
  company,
  email: `${name.split(' ')[0].toLowerCase()}@example.com`,
  escalate,
});

const item = (o) => ({
  id: uid('i'),
  owner: 'Me',
  waitingOn: 'Nobody',
  light: 'green',
  sets: [],
  threePP: null,
  documents: docs(),
  contacts: [],
  atlasRef: '',
  devRefs: '',
  goLive: '',
  nextStep: '',
  createdAt: hoursAgo(24 * 30),
  ...o,
});

export function seedState() {
  return {
    phases: DEFAULT_PHASES,
    me: 'Me',
    items: [
      item({
        name: 'Northwind Foods: 204/990/214/210',
        partner: 'Northwind Foods',
        type: 'workstream',
        phase: 'mapping',
        waitingOn: 'BitFreighter',
        sets: sets({ 204: 'Started', 990: 'Started', 997: 'Finished', 214: 'Not started', 210: 'Not started' }),
        atlasRef: 'WKS-100101',
        nextStep: 'BitFreighter to finish the 214 status code crosswalk',
        contacts: [contact('Dana Ortiz', 'EDI analyst', 'Northwind Foods'), contact('Lee Park', 'Mapping', 'BitFreighter')],
        activity: [
          note(30, 'Spec and test IDs sent to BitFreighter.'),
          log(29, 'Moved from Documents to BitFreighter mapping'),
          note(6, 'BitFreighter says 204 and 990 maps are close. 214 crosswalk next.'),
        ],
      }),
      item({
        name: 'Ridgeway Audit: 210 + 3PP',
        owner: 'Taylor Brooks',
        partner: 'Ridgeway Audit',
        type: 'workstream',
        phase: 'testing',
        light: 'yellow',
        waitingOn: 'Partner',
        sets: sets({ 210: 'Finished', '3pp': 'Started' }),
        atlasRef: 'WKS-100102',
        devRefs: 'DEV-200310',
        nextStep: 'Partner to confirm they received the test BOL on their SFTP',
        threePP: {
          portal: 'Ridgeway document portal',
          connection: 'SFTP',
          filename: '{PO}_{DOCTYPE}.pdf (no send time)',
          labelMap: 'BOL → BL, POD → PD',
          docs: [
            { type: 'BOL', status: 'Sent' },
            { type: 'POD', status: 'Not sent' },
            { type: 'Customer invoice PDF', status: 'Confirmed by partner' },
          ],
        },
        contacts: [contact('Jordan Wells', 'Onboarding', 'Ridgeway Audit', true)],
        activity: [
          note(72, '210 certified. Starting document testing.'),
          log(71, '210 Freight invoice: Finished'),
          note(20, 'Resent the BOL with the PO-number filename. Waiting on partner to confirm.'),
        ],
      }),
      item({
        name: 'Summit Beverage LTL tenders',
        partner: 'Summit Beverage',
        type: 'project',
        phase: 'hypercare',
        sets: sets({ 204: 'Finished', 990: 'Finished', 214: 'Finished' }),
        atlasRef: 'PRJ-1042',
        goLive: '2026-11-24',
        nextStep: 'Spot-check a few loads in BitFreighter each morning',
        contacts: [contact('Sam Reyes', 'Transportation manager', 'Summit Beverage', true)],
        activity: [log(240, 'Moved from Deployment to Hypercare'), note(30, 'Checked 6 loads in BF, all clean.')],
      }),
      item({
        name: 'Unmapped customer ID on tender',
        owner: 'Taylor Brooks',
        partner: 'Summit Beverage',
        type: 'incident',
        phase: 'mapping',
        light: 'red',
        waitingOn: 'IEL',
        sets: sets({ 204: 'Started' }),
        documents: [],
        atlasRef: 'INC-300455',
        nextStep: 'Find which customer the new BitFreighter ID belongs to and send the mapping',
        activity: [note(3, 'Tender failed: customer ID not mapped in BitFreighter.')],
      }),
      item({
        name: 'Harbor Retail: 3PP to customer portal',
        partner: 'Harbor Retail',
        type: 'workstream',
        phase: 'documents',
        waitingOn: 'Partner',
        sets: sets({ '3pp': 'Not started' }),
        documents: docs(1),
        atlasRef: 'WKS-100107',
        nextStep: 'Waiting on SFTP credentials (to be shared by Bitwarden Send)',
        threePP: { portal: '', connection: 'SFTP', filename: '', labelMap: '', docs: [{ type: 'BOL', status: 'Not sent' }, { type: 'POD', status: 'Not sent' }] },
        contacts: [contact('Morgan Lee', 'AP supervisor', 'Harbor Retail')],
        activity: [note(50, 'Kickoff done. Partner wants BOL and POD.')],
      }),
      item({
        name: 'Lakeshore Paper: full EDI',
        owner: 'Casey Nguyen',
        partner: 'Lakeshore Paper',
        type: 'project',
        phase: 'training',
        sets: sets({ 204: 'Finished', 990: 'Finished', 997: 'Finished', 214: 'Finished', 210: 'Started' }),
        atlasRef: 'PRJ-1038',
        goLive: '2026-12-08',
        nextStep: 'Training session with the brokers on Thursday',
        activity: [log(96, 'Moved from Testing to Broker training'), note(40, '210 still in partner testing; not blocking go-live.')],
      }),
      item({
        name: 'Cobalt Freight Pay: 210',
        partner: 'Cobalt Freight Pay',
        type: 'workstream',
        phase: 'testing',
        light: 'yellow',
        waitingOn: 'Dev team',
        sets: sets({ 210: 'Started' }),
        atlasRef: 'WKS-100104',
        devRefs: 'DEV-200298',
        nextStep: 'Dev fix for the invoice number in the B3 segment',
        activity: [note(48, 'Partner says the invoice number is wrong. Dev ticket raised.')],
      }),
      item({
        name: 'Granite Supply: 204/214',
        owner: 'Casey Nguyen',
        partner: 'Granite Supply',
        type: 'workstream',
        phase: 'live',
        sets: sets({ 204: 'Finished', 214: 'Finished' }),
        atlasRef: 'WKS-100088',
        goLive: '2026-10-30',
        activity: [log(700, 'Moved from Hypercare to Live')],
      }),
    ],
  };
}
