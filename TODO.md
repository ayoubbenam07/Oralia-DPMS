# Finance & Reports TODO

The finance and reports implementation is in progress. The Prisma migration has not been applied.

## Remaining work

- [ ] Review report definitions and calculations with the clinic’s final business rules, including appointment status handling, date boundaries, retention windows, and estimate acceptance counts.
- [ ] Add the L13 scheduled export flow and persistent export history once schedule cadence, recipient behavior, and retention are defined. Keep external delivery disabled until its destination is approved.
- [ ] Define and connect data sources for L9 patient age and commune, L11 satisfaction/NPS, and L12 laboratory turnaround and stock-watch reporting.
- [ ] Add clinic act reference rows so the catalog and care-sheet preparation can be used with real data.
- [ ] Complete visual review of G1–G13 and L1–L14 against the remaining Figma states and refine layout/state differences.
- [ ] Apply the finance/plans schema migration when database rollout is scheduled.
- [ ] Run an end-to-end review against a configured database, including role-scoped responses and print/export workflows.
