# Decisions

## Active Decisions

1. This sample uses a Customer Success workflow, not software engineering work, to prove `squad watch --execute` extensions are domain-agnostic.
2. Capabilities stay repo-local under `.squad/capabilities/*.js`; there is no marketplace or automatic package installation in this sample.
3. Optional integrations must use `preflight()` and skip cleanly when their environment is not configured.
