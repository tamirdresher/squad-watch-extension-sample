# Work Routing

This sample routes customer-success work by domain label.

| Work type | Label | Owner |
|---|---|---|
| Account health, executive sponsor risk, red accounts | `squad:avery` | Avery |
| Ticket intake, severity ordering, queue hygiene | `squad:priya` | Priya |
| Renewal dates, risk digests, expansion/risk tradeoffs | `squad:marco` | Marco |
| Customer-facing follow-up drafts and tone | `squad:nina` | Nina |
| CRM hygiene, downstream sync, housekeeping artifacts | `squad:dana` | Dana |

The watch-extension sample keeps this routing intentionally lightweight. The main feature under test is repo-local watch capabilities, not a production Customer Success operating model.
