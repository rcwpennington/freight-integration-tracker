# Integration Board

A free, simple Jira-style board for freight EDI and API integrations: **204, 990, 997, 214
and 210**, from kickoff through hypercare. Built with React.

- **Board** with seven phases: Kickoff & documents → Mapping → Testing → Training →
  Deployment → Hypercare → Live. Drag cards between them.
- **Drill in** on any integration for a transaction-set tracker (Not started → Mapping →
  Testing → Certified → Live), a 19-step milestone plan with due dates, a document checklist
  (different for EDI and API), contacts, and an activity log.
- **Drag detection**: overdue milestones and quiet integrations turn cards *At risk* or
  *Escalate* (rules in `src/lib/model.js`), and the app drafts the escalation email to the
  contacts marked Escalate.
- **AI updates**: [`public/ai-context.md`](public/ai-context.md) tells an AI assistant with
  inbox access how to update the board from email on Monday, Wednesday and Friday and send
  escalations. Export the board as JSON, let the AI update it, and import the result.

Data stays in your browser (localStorage). There's no server and no account, so it's free to
run anywhere. Sample integrations, companies and people are fictional.

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/, ready for Netlify or any static host
```

Made with AI assistance (Claude Code).
