# EDI Integration Board

A simple board for keeping track of EDI work: **projects, workstreams and INCs**, placed by
**phase**, so anyone can see at a glance where each one is.

Built from feedback on the first version: no 19-step milestone plans and no "in dev / in
progress" statuses. The work is mostly done by partners and BitFreighter, so each item just
needs a phase, a light, who has the next move, and quick notes.

- **Board and list views.** On the board, each phase is a column and you drag cards between
  them. The list shows everything in one table, with the phase and light editable in the row.
- **Phases you can rename.** They start as Intake & specs → BitFreighter mapping → EDI testing →
  Document testing → Broker training → Hypercare → Live. Change them in **Settings**.
- **Green / yellow / red light** on every item, set by hand, with counts in the header.
- **Waiting on**: IEL, BitFreighter, Partner, Dev team or Nobody.
- **Quick notes.** The note button on every card and row opens a small box: type an update,
  press Ctrl+Enter, and you're done without opening the item. Notes and phase changes show up
  in the item's Activity.
- **Scope**: 204, 990, 997, 214, 210 and **3PP** (third party portal: sending load image
  documents such as BOLs, PODs and invoice PDFs to the customer's portal). 3PP items get a
  setup section for the portal, connection (SFTP/API/portal upload), the filename rule,
  document label mapping, and the testing status of each document type.
- **Atlas links**: each item holds its Atlas ticket (WKS/PRJ/INC) and linked DEV tickets.

This is a demo of how the board should work. The plan is for it to live in Atlas, with Atlas's
styling and real ticket links.

Data stays in your browser (localStorage). Export and import JSON from Settings. The sample
partners, people and ticket numbers are made up. Don't put credentials in it: share those
with Bitwarden Send.

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

Made with AI assistance (Claude Code).
