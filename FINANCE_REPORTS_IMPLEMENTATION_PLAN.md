# Finance & Reports Implementation Plan

Scope: Figma frames G1–G13 and L1–L14. This document records the frame-title mapping, the current repository state, role boundaries, and an implementation sequence.

## Readiness status

Implementation is in progress under the user's approval of the provisional assumptions. G1–G13 now have first-pass UI/API/schema slices: payment and immutable receipt flows, cancellation requests and reversals, vault, receivables and indicative schedule, cash declarations/close, expenses/profitability/catalog, estimate tracking, receipt archive, and care-sheet preparation. L1–L8 and L10 have report endpoints and a Dentist-only report workspace; L9/L11/L12 return explicit unavailable states because the required data sources do not exist. L13 has period filtering plus CSV export and browser print output; persistent schedules, recipient delivery, and export history remain unimplemented. L14 has a constrained aggregate builder API and UI. The migration remains unapplied as requested.

### Implementation progress

- `POST /payments` checks plan ownership, keeps Baridi Mob disabled, rejects over-balance payments, and atomically updates balances. Optional idempotency keys prevent duplicate submissions. Each committed payment receives an immutable receipt snapshot and stable unique number.
- G3 Receptionist requests require a reason. Dentist review requires a reason; approval creates a separate negative counter-payment and restores the plan balance without changing the original payment.
- G7 Receptionist count submission returns acknowledgement only. Dentist close reads expected/count/variance and persists the close state; expected cash uses opening float + cash payments − non-voided expenses.
- G8 stores integer-DA expenses with category/date/description/recorder, excludes voided entries from totals, and exposes monthly category totals and recent rows.
- G9 returns monthly collections net of counter-payments minus expense occurrence-date totals. G10 exposes a read-only, effective-date versioned clinic-act catalogue; the UI shows an empty state until clinic reference rows exist.
- G4 exposes a Dentist-only current-day and month-trend vault. G5 groups current positive plan balances by plan start date using the exact design bands. G6 is an indicative view of posted patient-specific plan payments and the remaining amount, without invented due dates.
- Prisma schema validation and frontend TypeScript checks/production build pass. No database URL is configured in this checkout, and the user asked to leave the migration for later, so it has not been applied.
- G11 creates and tracks estimate versions and status transitions, with 30-day presented/accepted totals. G13 prepares a care-sheet snapshot from a selected patient, active clinic act, session date, and organism, with a print view.
- G12 provides Dentist-only receipt archive search by receipt number, date, or patient and reprint access.
- Reports provide period filters and Dentist-only endpoints/UI. L9 demographics, L11 NPS, and L12 laboratory/stock reports are explicit unavailable states because those sources are absent. L13 exports use local CSV download and browser print; no external delivery is configured. L14 accepts an allowlisted set of dimensions, measures, and chart types.

## Verified Figma frame map

### G — payments, cash, expenses, and related treatment-plan flows

| Frame | Figma title | Role(s) shown | Planned behavior |
| --- | --- | --- | --- |
| G1 | Paiements — Encaissement rapide | Dentist, Receptionist | Record a patient/plan payment using the visible amount presets and active cash method, preview the remaining balance, and save the payment. |
| G2 | Paiements — Reçu de versement | Dentist, Receptionist | Show a numbered receipt with patient, plan, amount, method, new balance, and clinic signature/seal area; print to the N3 A5 receipt template. |
| G3 | Paiements — Demander une annulation — motif obligatoire / Annuler un versement — motif obligatoire | Receptionist, Dentist | Receptionist requests cancellation and Dentist reviews the cancellation state. Both roles have reason-required states; G3b also shows a reason-entered “Prêt” state. The final approval/denial action is not confirmed by the visible copy. |
| G4 | Paiements — Coffre financier / Accès réservé | Dentist (normal); Receptionist, Informaticienne, Assistant (restricted) | Dentist-only “Encaissements et historique” financial-vault view; show the restricted state to the other three roles. |
| G5 | Paiements — Soldes à recouvrer | Dentist | Review outstanding balances in the exact Figma bands 0–30 j, 31–60 j, 61–90 j, and Plus de 90 j. |
| G6 | Paiements — Échéancier de Samir Mekki | Dentist, Receptionist | Review an indicative, patient-specific payment schedule and its amount allocations. |
| G7 | Caisse & dépenses — Clôture de caisse | Dentist | Dentist cash close with Figma labels “Attendu,” “Compté,” and “Écart,” plus a “Clôturer” action; retain closing user/time/variance. |
| G7 (role variant) | Paiements — Clôture de caisse | Receptionist | Receptionist declares the counted amount in DA. Figma explicitly says reconciliation is reserved for the Dentist. |
| G8 | Caisse & dépenses — Dépenses du cabinet | Dentist | Add expenses; review period totals, a category breakdown, and a recent-expenses table. |
| G9 | Caisse & dépenses — Résultat et rentabilité | Dentist | Show period revenue and expense values with the result defined as revenue less expenses. |
| G10 | Caisse & dépenses — Catalogue des actes | Dentist | Review a clinic-act catalog with act, category, and price columns. The visible frame does not establish add/edit actions. |
| G11 | Plans & devis — Suivi des devis | Dentist, Informaticienne | Track presented and accepted estimates and review the acceptance summary. |
| G12 | Paiements — Archives des reçus et factures | Dentist | Search receipts/invoices by receipt, date, or patient and reprint without changing payment history. |
| G13 | Plans & devis — Préparer une feuille de soins | Dentist, Informaticienne | Select a patient, act, session date, and organism, then prepare the care-sheet document. |

G11 and G13 are adjacent Plans & Devis screens, not cash-ledger screens. Keep their shown Informaticienne access while protecting payment totals, cash close, and reports.

### Additional verified finance copy and states

- The G7 Receptionist count declaration includes the explicit input prompt **“Saisir le montant en DA”** for its **“Montant compté”** field. Do not attribute this exact prompt to G1: Figma search found one occurrence, in the G7 cash-declaration frame. G1 confirms amount presets and cash/Baridi Mob method states, but its free-entry field label and date/note controls remain unverified.
- The Receptionist G7 state says **“Déclarez le montant compté. Le rapprochement est réservé au Dentiste.”** Therefore, the Receptionist may enter the counted amount, but only the Dentist can see/perform reconciliation.
- A Figma access note says **“montants individuels seulement à l’accueil ; rapports Dentiste.”** Keep individual amounts limited to the reception workflow and aggregate reports Dentist-only.
- G4’s Dentist frame is titled **“Coffre financier”** and its subtitle says **“Encaissements et historique · Accès Dentiste uniquement.”** Figma contains matching restricted-state variants for Receptionist, Informaticienne, and Assistant. This is the Dentist-only aggregate financial vault/history view, not blanket denial of `/payments`: G1/G2/G6 and Receptionist G7 remain separately shown as accessible workflows.
- G3 includes a Dentist **“Annuler un versement”** state and a Receptionist **“Demander une annulation”** state. The Receptionist screen says **“Validation par le Dentiste requise”** and offers **“Envoyer au Dentiste”**. G3b includes the reason-entered **“Prêt”** state for both roles. This confirms Dentist validation is required after the Receptionist submits, but does not show the resulting approval/denial controls or statuses.
- A readable inspection of the **Receptionist G1** frame shows a **“Montant reçu”** field with the mock value **5 000 DA**, four visible presets **V1 — 1 000 DA**, **V2 — 2 000 DA**, **V5 — 5 000 DA**, and **V10 — 10 000 DA**, the **Espèces** method, and a **Baridi Mob** option labeled **“Prévu dans une prochaine version.”** It also shows the sample remaining balance **10 000 DA** and **“Enregistrer le versement.”** These amounts are mock data. Baridi Mob is visibly future/inactive in this screen. The field is clearly present, but editing behavior, preset-to-field interaction, and custom-amount validation were not confirmed from the static frame. Do not reduce the preset list to V2/V5/V10.
- A Dentist G1 frame is present, but the canvas could not be brought to a readable scale for a control-by-control comparison in this pass. The Receptionist G1 details above must not be assumed to prove that every Dentist control/state is identical.
- The G2 confirmation frame shows receipt number **V-2026-1125**, a **25/11/2026 à 10:42** timestamp, a patient/plan reference, **5 000 DA**, payment method, **10 000 DA** new balance, and a clinic signature/seal area. These values are mock data. Its **“Imprimer le reçu”** action is wired to **N3 • Impressions • Reçu de versement • Cabinet • A5**, confirming the print-template mapping for the receipt. Both Dentist and Receptionist variants are present.
- G5 labels its breakdown **“Ancienneté des soldes”** and explicitly shows **“0–30 j,” “31–60 j,” “61–90 j,”** and **“Plus de 90 j.”** The first three labels and oldest bucket were each found inside the G5 Dentist frame. Any displayed amounts are mock data; the aging anchor, treatment of partial payments, and snapshot behavior remain undefined.
- G6 labels its plan **“Plan indicatif pour ce patient uniquement”** and includes a **“Versements intermédiaires”** row. Visible sample allocations are 40 000 DA, 25 000 DA, and 15 000 DA. These are mock values; no installment due dates were visible, so this screen does not by itself confirm a formal future-dated installment schedule.
- G12 provides the search prompt **“Rechercher un reçu, une date ou un patient…”** and guidance **“Consultez et réimprimez sans modifier l’historique.”** Its recent-document table visibly includes receipt/document identifiers, patient, and date. Confirm row actions and how invoice records relate to receipt records.
- Further inspection of the G3 Dentist state confirms the action is a **counter-payment (contre-versement)**: **“Le versement original reste dans le journal. Le contre-versement est enregistré séparément.”** The displayed example references a payment dated 25/11/2026 for 5 000 DA; that amount/date are mock data. The original payment must remain immutable and any authorized reversal must be represented as a separate, auditable ledger entry. Keep the Receptionist request path distinct from the Dentist counter-payment action; request disposition controls remain unverified.
- The G7 Receptionist screen is a **“Déclaration du 25/11/2026”** with a **“Montant compté”** field and a **“Transmettre au Dentiste”** action. This confirms that the Receptionist submits a dated count declaration for Dentist follow-up; the Dentist owns later reconciliation. The displayed date is mock data.
- The G7 Dentist close frame explicitly labels the comparison values **“Attendu,” “Compté,”** and **“Écart,”** and includes the **“Clôturer”** action. This confirms a three-value reconciliation display and a close action, but not the expected-cash eligibility rules, the variance sign convention, whether the close action is final/irreversible, or whether a separate reconciliation step precedes closing.
- The G8 expense dashboard shows an **“Ajouter une dépense”** action, a period total, a **“Dépenses de novembre par catégorie”** breakdown, and a **“Dernières dépenses”** table with date, object, and amount information. Its visible sample period is **Novembre 2026** and its **635 000 DA** total, categories, and rows are mock data. The add-expense form and its validation/attachment controls were not visible in the inspected state, so those entry details still need confirmation.
- The G9 dashboard labels the measure **“Recettes moins dépenses”** for **“Novembre 2026 au 25/11.”** Its chart shows **985 000 DA** in revenue and **−635 000 DA** in expenses; these are mock values. Preserve the explicit revenue-minus-expenses meaning, while confirming which payment/expense date rules feed each side before implementation.
- The G10 screen shows an **“Actes du cabinet”** table with **Acte**, **Catégorie**, and price columns. Search found no **“Ajouter un acte”** label on the page, and the inspected frame does not expose a clear create/edit action. Confirm whether the catalog is read-only here or edited through another state before implementing mutations; the displayed rows and prices are mock data.
- The G11 estimate screen says **“Sur les 30 derniers jours · 31 devis acceptés sur 46”** and **“31 devis acceptés sur 46 présentés : 67 %.”** The frame also shows an estimate-status breakdown. The period, counts, percentage, and row values are mock data; the design confirms an accepted-versus-presented summary but not how withdrawn, revised, expired, or duplicate quotes affect the denominator.
- The G13 care-sheet screen exposes **Patient**, **Acte**, **Date de la séance**, and **Organisme** inputs, plus a **“Préparer le document”** action. Its visible patient, act, date, and organism are examples. The screen confirms a document-preparation workflow, but not whether its print layout is the N3 **Devis** template or a separate care-sheet template.
- L4 displays an absence-count card and a rate trend with a visible 25% comparison reference. Its 85/483 count and point values are mock data; the visual does not define the denominator or appointment-status treatment.
- L2 includes a **“Temps gagné”** KPI component with loading and populated variants; the populated card says **“Temps gagné estimé : 72 min.”** Treat 72 minutes as a mock display value. The card confirms the measure and states are surfaced, but does not define the source events or formula; do not assume the current backend’s 18-minutes-per-callback estimate is the approved L2 calculation.
- L5 states **“Analysez les encaissements par période et par type de soin.”** It includes **“Tendance des recettes”** and **“Recettes par catégorie”** views. The sample range copy says **“Novembre arrêté au 25/11 • Décembre non commencé”**; the visible November tooltip reads **985 000 DA**. These period/amount values are mock data, and exact payment-date, timezone, and category mapping rules remain to be confirmed.
- L6 is titled **“Recouvrement”** and describes following open balances and their age. Its aging chart visibly uses **0–30 j**, **31–60 j**, **61–90 j**, and **Plus de 90 j** bands. The amounts in the chart are mock values; this frame confirms the bucket labels but not due-date rules, how balances enter aging, or historical snapshot behavior.
- L7 is titled **“Plans et acceptation”** with a **“30 derniers jours”** estimate funnel. The sample shows **46 devis présentés**, **31 acceptés**, **28 commencés**, and **19 terminés**, with **“Acceptation : 67 %”** and **“31 devis acceptés sur 46 présentés : 67 %.”** Counts and period are mock data. The visible ratio is accepted/presented; the quote lifecycle events and treatment of withdrawn, revised, expired, or duplicate quotes still need product definitions.
- L8’s frame title is **“Rétention et perdus de vue”**, confirming it is a distinct patient-retention report. Its detailed rules and sample values still need inspection.
- L8 text search confirms the report sections **“Rétention des nouveaux patients”** and **“Patients perdus de vue.”** The retention card has a Figma **“Données disponibles”** variant. These labels confirm both retained-new-patient and lost-follow-up views and at least one populated state, but not the cohort/window rules or the mock counts.
- L9’s subtitle says **“Découvrez les tranches d’âge et les communes les plus représentées.”** Search confirms the **“Pyramide des âges”** and **“Patients par commune”** charts. Figma shows a **“Données disponibles”** variant for the age pyramid and a **“Chargement”** variant for the municipality chart. The age bands, municipality grouping/ranking rules, and displayed sample values still need detailed inspection. Current patient records have neither age/birth-date nor commune fields, so these charts need an approved source and collection rule before they can show real data.
- L10 includes **“Répartition des temps d’attente”** and a sample card **“19 min d’attente moyenne.”** The 19-minute figure is mock data. The screen confirms an average and a distribution view, but not the measured interval or how incomplete queue visits are handled.
- L11 includes **“Satisfaction des patients”** and the visible sample **“38 réponses • 90 derniers jours”** with an NPS chart. The count and window are mock data; no survey/NPS response source currently exists in the repository.
- L12’s frame contains **“Délais des laboratoires”** and **“Articles à surveiller”** sections. Its subtitle says **“Suivez les délais de réalisation et les articles à surveiller.”** Visible sample copy says **“Trois articles à surveiller avant la prochaine commande.”** Treat the count as mock data. The report’s exact laboratory turnaround definition and stock-watch rule are not specified. Keep these L12 report sections distinct from H4’s separate **“Délais du laboratoire”** workflow.

### Chart and print-library evidence

- The Figma cover states that the design contains **27 chart families** and **12 print templates**. These are design inventories, not evidence of reusable chart or print code in the repository. Implement shared frontend primitives that cover the specified families/templates.
- Searchable chart labels include **Tendance des recettes**, **Nouveaux et existants**, **Taux d’absence**, **Objectif de nouveaux patients**, **Origine des nouveaux patients**, **Temps gagné**, and **Satisfaction des patients (NPS)**. The L2 “Temps gagné” component has loading and populated variants; the chart library also names tooltip, empty, and loading states, plus a “data available” variant. Searchable text alone does not enumerate all 27 chart families; inspect the full library page before implementing chart coverage.
- Report screens expose a **Période** selector. The shared empty-state copy is **“Aucune donnée pour cette période. Modifiez la période pour voir d’autres résultats.”** L4 says **“85 absences sur 483 rendez-vous sur la période”** and **“Comparez les absences à la référence de 25 %.”** The count and 25% reference are visible design samples; they do not settle the rate denominator or establish a clinic-wide policy threshold.
- Figma search exposes these 12 N3 print templates and page formats: **Agenda du jour (A4)**, **Devis (A4)**, **Reçu de versement (A5)**, **Ordonnance (A5)**, **Certificat médical (A4)**, **Attestation de présence (A4)**, **Fiche patient (A4)**, **Consentement (A4)**, **Lettre d’adressage (A4)**, **Bon de commande laboratoire (A4)**, **Étiquette dossier (label)**, and **Rapport mensuel (A4)**.
- G2, G12, and G13 establish receipt, invoice archive, and care-sheet workflows. The N3 list names a Devis template but no separate “feuille de soins” template; confirm whether G13 uses the Devis template or needs a distinct print layout.

### L — reports and analytics

| Frame | Figma title | Role(s) shown | Planned data/output |
| --- | --- | --- | --- |
| L1 | Rapports et analyses — Aperçu des rapports | Dentist | Report landing page and high-level KPI summary. |
| L2 | Rapports et analyses — Activité et productivité | Dentist | Clinic/session activity and productivity. |
| L3 | Rapports et analyses — Nouveaux patients et acquisition | Dentist | New-patient trend and acquisition sources. |
| L4 | Rapports et analyses — Absences et annulations | Dentist | Appointment absence/cancellation counts and rates. |
| L5 | Rapports et analyses — Recettes et catégories | Dentist | Revenue over time and by work/payment category. |
| L6 | Rapports et analyses — Recouvrement | Dentist | Open balances and collection progress, grouped into four visible age bands: 0–30, 31–60, 61–90, and over 90 days. |
| L7 | Rapports et analyses — Plans et acceptation | Dentist | 30-day estimate funnel for presented, accepted, started, and completed quotes; accepted/presented rate. |
| L8 | Rapports et analyses — Rétention et perdus de vue | Dentist | New-patient retention and lost-to-follow-up views. |
| L9 | Rapports et analyses — Démographie | Dentist | Age pyramid and patients-by-commune views. |
| L10 | Rapports et analyses — Délais d’attente | Dentist | Average wait-time card and wait-time distribution view. |
| L11 | Rapports et analyses — Qualité et satisfaction | Dentist | Patient satisfaction/NPS view with a response count and 90-day sample window. |
| L12 | Rapports et analyses — Laboratoire et stock | Dentist | Laboratory turnaround and stock-watch sections (“Délais des laboratoires”, “Articles à surveiller”). |
| L13 | Rapports et analyses — Rapports planifiés et exports | Dentist | Saved/scheduled reports and export actions. |
| L14 | Rapports et analyses — Constructeur de rapport | Dentist | Select an indicator, a dimension, and a chart type, then preview the custom report. The default frame shows example values “Patients par jour”, “Jour de la semaine”, and “Barres verticales”. |

The frame names establish report topics, but exact KPI definitions, formulae, date presets, table columns, and the complete set of export options still need confirmation against the detailed mockups and product rules before implementation.

L3’s detailed design includes the cards/views **“Objectif de nouveaux patients”** and **“Origine des nouveaux patients”**. Visible sample copy reads **“112 nouveaux patients • 90 derniers jours”** and **“Seuil minimal de 40 % • 10 nouveaux sur 24.”** Treat the counts and period as illustrative design data. The 40% threshold is also present in the existing daily analytics response, so its target value is corroborated across Figma and the current product; the exact denominator, cohort event, period semantics, and whether the target is configurable remain unconfirmed. An acquisition-origin breakdown is shown, but no referral/acquisition source is present in the current patient schema.

L1’s report overview also contains a **“Cible : 40 %”** target label. This confirms that the 40% target is surfaced in the report experience, but does not establish which exact L1 metric it qualifies or the calculation window/denominator.

### L13–L14 visible controls and remaining unknowns

The detailed default L13 frame shows an **“Paramètres de l’export”** form with **Rapport**, **Période**, and **Format** selectors. Visible example values are **Activité et productivité**, **Novembre 2026**, and **PDF**. Helper copy says **“Le PDF contient l’impression. Choisissez le CSV pour retravailler les données.”** This confirms PDF and CSV export choices and their intended distinction; the example report and month are mock selections, not fixed defaults. A **“Destinataire”** label is also present in the L13 design, confirming recipient-related UI. The Dentist frame includes an **“Exporter”** action. The recipient control type, available values, and relationship to export delivery remain unclear. Figma text search did not surface **“Planifier,” “Fréquence,”** or **“Récurrence”** on this page; because part of the frame is obscured by the properties panel, this does not prove scheduling controls are absent. The only “Planning hebdomadaire” match found elsewhere was D2 Agenda, with Dentist/Informaticienne/Receptionist/Assistant variants; it does not establish a weekly L13 report schedule.

The detailed default L14 frame shows **Indicateur**, **Dimension**, and **Type de graphique** selectors plus a chart preview. Visible example values are **Patients par jour**, **Jour de la semaine**, and **Barres verticales**. These are examples, not the complete allowed field/value lists. Treat the following as unresolved design requirements, not implementation defaults:

| Area | Confirm from detailed mockup/product rules |
| --- | --- |
| L13 schedule | Whether reports can be scheduled, supported frequencies, timezone, start/end behavior, and pause/delete controls. The search did not find “Planifier,” “Fréquence,” or “Récurrence,” but the obscured frame prevents treating that as proof of absence. |
| L13 delivery | The Dentist frame has an “Exporter” action and a “Destinataire” label, but its control, values, and delivery channel are unclear. Confirm download vs another destination, recipient rules, CSV export behavior, retention/history, and failure/retry visibility. PDF and CSV are confirmed format choices. |
| L14 builder | Complete indicator/dimension/chart option lists, whether filters/date range are included, grouping/sorting, save/run behavior, and validation/error states. |
| Cross-cutting | Whether custom reports can include patient-level data, export row limits, and whether scheduled reports use a saved definition or a snapshot of the current result. |

Until confirmed, constrain any future builder to an explicit server-side allowlist of report fields and aggregates, with Dentist-only authorization and validated range/filter inputs. Never accept arbitrary query fragments from the client. This is a security/design recommendation, not a Figma-confirmed behavior.

## Repository baseline

- `/payments` and `/cashflow` now have first-pass implementations. `/reports` and `/plans` remain `ModuleWorkspacePage` placeholders; the other repository facts below describe the pre-implementation baseline unless explicitly updated.
- `frontend/AGENTS.md` defines the existing frontend conventions for later implementation: use the shared Axios `apiClient`, React Query hooks, the existing `HashRouter`/`ProtectedRoute` setup, and shared UI/design-token components. Keep finance/report API functions and typed payloads in the established `src/renderer/src/api/` and `types/` structure; do not introduce parallel request/state/UI patterns.
- A separate `FastVisitPage` at `frontend/src/renderer/src/features/chairside/FastVisitPage.tsx` has a mocked “Visite rapide” interaction with V1/V2/V5/V10 presets, direct amount entry, and a remaining-balance preview. Its save calls `useClinicStore().saveFastVisit`, which stores the demo record in React state; it does not create a `Payment` or call the backend. Treat it as a visual/input reference, not as an implemented G1 payment workflow. Its V1 preset and 500-DA input step also differ from G1’s visible V2/V5/V10 buttons.
- `frontend/src/renderer/src/components/AppShell.tsx` already exposes the finance navigation with Dentist/Receptionist visibility for payments and Dentist-only visibility for cash management and reports.
- The finance and plans routes are nested under the app-wide `ProtectedRoute`, which enforces authentication and lock state. They do not pass role lists to that guard; instead, `/payments`, `/cashflow`, and `/reports` pass `allowedRoles` to `ModuleWorkspacePage`, which renders a client-side “Accès réservé” state. Neither frontend mechanism replaces backend authorization, and the `/payments` gate still must preserve its Receptionist workflows while restricting G4/G5/G12 views within the page.
- The existing `/plans` route and sidebar item both allow Dentist and Informaticienne, matching the roles shown for G11/G13. It is still a `ModuleWorkspacePage` placeholder, so G11/G13 should be implemented under this Plans & Devis access boundary or another route with the same two-role policy; they must not be placed behind the Dentist-only `/reports` or `/cashflow` gate.
- `backend-setup/src/modules/payments/` supports payment creation, per-patient payment history, and Dentist-only daily/weekly/monthly totals. Payment records are linked to treatment plans and carry an amount, method, date, coded note, and recorder.
- `POST /payments` and `GET /payments/patient/:patientId` currently allow `INFORMATICIENNE`, although Figma shows G1/G6 for Dentist and Receptionist only. The patient-history response includes payment rows, plan totals, and a per-patient summary (`totalAgreedDA`, `totalPaidDA`, `totalRemainingDA`); patient-scoped does not make it an approved Informaticienne response.
- `backend-setup/API_DOCUMENTATION.md` documents those same payment roles, so the access gap is present in both executable middleware and the API contract. Update both when implementation is authorized; do not treat the existing documentation as a separate source of the intended Finance screen access.
- `GET /treatments/patient/:patientId` currently allows all staff and a patient token scoped to that patient. Its explicit response projection includes `totalPriceDA`, `totalPaidDA`, and `remainingBalanceDA`. No caller of this GET route was found in the current renderer, and there is no separate mobile-app source tree in this repository; the patient-token API contract is still documented. Split or project by purpose for G11/G13 vs G6, preserve patient self-only scope, and decide which individual plan amounts each staff role may see before changing the shared contract.
- `GET /patients/:id` also allows all staff. Its controller passes only the patient ID to the service, which includes every treatment plan using Prisma’s default scalar selection, including `totalPriceDA`, `totalPaidDA`, and `remainingBalanceDA`; clinical sessions and appointments are also returned from this general profile query. This exposes individual plan amounts through a general clinical-profile response, including to Assistant. Keep the clinical profile available as intended, but pass authorization context into a role-aware projection or split purpose-specific reads: Dentist for finance, Receptionist only for the individual payment/schedule work shown, Informaticienne only for approved G11/G13 fields, and no plan amounts for Assistant unless product rules confirm otherwise.
- `GET /sessions/patient/:patientId` allows all staff and patient tokens scoped to their own patient. Its service includes `payments: true`, so default payment scalar fields expose amount, method, and date to every staff role, including Assistant. Keep patient self-scope intact, but remove or role-project linked payment details for staff responses according to G1/G6 vs G11/G13 needs; preserve patient-token behavior only if its documented contract requires payment details.
- The broad appointment and queue response projections inspected include appointment/queue fields and patient identity, but no payment relation or amount/balance field. Keep them in the general operational scope unless a later report or screen adds finance data to those responses.
- `backend-setup/src/modules/analytics/` provides a daily operational summary and only includes revenue fields for Dentists. There are no L1–L14 report endpoints.
- `backend-setup/prisma/schema.prisma` has `TreatmentPlan` and `Payment`, but no cash-session, expense, receipt/invoice, cancellation-request, or report-schedule entities.
- The only backend verification script found is `backend-setup/scripts/test-appointments.sh`; it covers appointment/patient-scope behavior, not payments, cash, reports, document output, or finance response projections. `backend-setup/package.json` has no test script. The acceptance checks below are requirements, not existing automated coverage; no tests were added or run during this no-code pass.
- The repository has two overview chart components under `frontend/src/renderer/src/features/overview/`, both currently driven by mock data. There is no chart dependency in `frontend/package.json`, no 27-family chart component library, and no finance print-template implementation found in the frontend/backend source. Treat the existing components as visual references, then build reusable components against real report data and the Figma states.

### Existing payment and analytics behavior to account for

- Payment insertion and plan-balance updates run inside one Prisma transaction, but creation has no idempotency key and does not reject payments above the remaining balance. Its read-then-write balance calculation should be designed for concurrent submissions before relying on the transaction alone for correctness.
- The current create path computes `remainingBalanceDA` as `max(0, totalPriceDA - totalPaidDA)` but still increments and stores `totalPaidDA` by the full incoming amount. A payment above the balance therefore can leave `totalPaidDA > totalPriceDA` while showing a zero balance. G1 needs a deliberate over-balance rule; do not treat the clamped display as sufficient validation.
- Payment totals aggregate all payment methods, with CASH and BARIDI_MOB split out. The schema comments describe BARIDI_MOB as planned future support, while the current endpoint already accepts it; confirm whether it is active and whether it belongs in cash-close or revenue totals.
- The current payment API accepts either `amountPaidDA` or a `codedNote` shorthand. The Receptionist G1 frame visibly has the “Montant reçu” field and V1/V2/V5/V10 presets, but the design does not establish whether preset clicks populate an editable amount, how custom values are validated, or whether a preset code is persisted as `codedNote`. Keep those UI/API details unresolved.
- The separate mocked Fast Visit form also demonstrates direct amount entry, but it uses a different V1/V2/V5/V10 set and stores only demo state. It does not establish G1’s input step, validation, or persistence behavior.
- `/payments/totals` mixes the selected period’s collection totals with `clinicWideUnpaidDA` and incomplete-plan count, which are current-state clinic-wide values rather than values scoped to the selected period. Do not reuse this response as a range-consistent L5/L6 report without defining the semantics.
- The daily analytics endpoint computes no-show rate as `NO_SHOW / (all appointments - CANCELLED)`, sets a fixed 25% baseline and 40% new-patient target, and estimates time gained as 18 minutes per queue callback. Figma independently confirms a 40% target label in L1 and an L3 “Seuil minimal de 40 %” example, but does not confirm the denominator, cohort event, period, or configurability. The 25% baseline and 18-minute estimate remain existing product assumptions, not verified L-report formulae; confirm them before carrying them into report screens.

### Proposed frame-to-route placement

This uses existing top-level routes as integration anchors; nested paths/tabs are proposals and are not present in the current router.

| Existing route | Frames to place there | Route access and nested boundary |
| --- | --- | --- |
| `/payments` | G1–G6, G7 Receptionist variant, G12 | Dentist/Receptionist route. Gate G4’s “Encaissements et historique” financial-vault view, G5, and G12 to Dentist; keep G1/G2/G3/G6 and the G7 counted-amount action available according to their frame roles. |
| `/cashflow` | G7 Dentist variant, G8–G10 | Dentist-only route, including cash reconciliation, expense entry, profitability, and priced-act catalog. |
| `/plans` | G11, G13 | Dentist/Informaticienne route, matching the existing sidebar and route roles. |
| `/reports` | L1–L14 | Dentist-only route for report pages, chart views, custom definitions, schedules, and exports. |

G4 is a nested access-denied state, not a separate broad route denial: the same `/payments` route hosts Receptionist-accessible frames. The specific gated view is confirmed as Dentist-only “Encaissements et historique”; the exact aggregate card/table fields and interaction behavior still need confirmation.

### Existing backend RBAC gaps

| Endpoint | Current authorization | Figma-aligned target |
| --- | --- | --- |
| `POST /payments` | Dentist, Receptionist, Informaticienne | Dentist and Receptionist only (G1). |
| `GET /payments/patient/:patientId` | Dentist, Receptionist, Informaticienne | Dentist and Receptionist only (G6); Informaticienne may receive only the purpose-specific plan/care data required by G11/G13. |
| `GET /treatments/patient/:patientId` | All staff and the patient themself | Split or project by purpose: Dentist/Informaticienne for G11/G13, Dentist/Receptionist for G6, and patient-self access only for patient tokens. Decide amount fields per role and preserve only fields required by each flow. |
| `GET /patients/:id` | All staff; includes treatment plans and their scalar fields | Preserve clinical-profile access but use role-specific financial projections: Dentist finance fields, Receptionist patient-level fields only, Informaticienne G11/G13 fields only, and no Assistant plan amounts unless confirmed. |
| `GET /sessions/patient/:patientId` | All staff and the patient themself; includes linked payments | Preserve patient-self session access; project payment relation by staff role/flow, limiting Receptionist to patient-level G1/G6 needs, Informaticienne to approved G11/G13 needs, and excluding payment fields for Assistant unless confirmed. |
| `GET /payments/totals` | Dentist only | Keep Dentist-only. |
| `GET /analytics/daily-summary` | All staff; service only adds `financials` for Dentist | Keep nonfinancial operational summary available to all staff; continue omitting financial fields from every non-Dentist response. |

G5’s receivables report and G7’s reconciliation data need new Dentist-only endpoints. G7’s Receptionist action should accept a counted amount without returning expected totals, variance, or the Dentist’s reconciliation view. Treat G4’s restricted screen as feedback after authorization fails, not as the security boundary.

### Indirect-response projection checklist

These projections are based on the current Prisma calls; the exact minimum fields for each Figma workflow still need confirmation. Keep existing clinical/self-service behavior that is outside the finance scope, while removing financial fields from roles that do not need them.

| Current response path | Current nested financial data | Projection boundary to implement |
| --- | --- | --- |
| `GET /payments/patient/:patientId` | Payment rows include model scalar fields; each row includes plan `totalPriceDA`, `totalPaidDA`, `remainingBalanceDA`; response includes `totalAgreedDA`, `totalPaidDA`, `totalRemainingDA`. | Dentist can receive individual history and summary. Receptionist is scoped to the selected patient’s G1/G6 workflow; return only fields those screens need. Informaticienne and Assistant receive no payment-history response. No role gets clinic-wide totals through this patient endpoint. |
| `GET /treatments/patient/:patientId` | Explicit plan projection contains `totalPriceDA`, `totalPaidDA`, and `remainingBalanceDA` alongside plan/clinical fields. | Dentist gets finance workflow fields. Receptionist gets only G6 patient-level plan/schedule fields. Informaticienne gets only fields needed by approved G11/G13 flows; do not assume access to payment history or aggregate totals. Assistant is denied. Patient-token access stays self-scoped; whether to retain financial fields in that contract is unresolved. |
| `GET /patients/:id` | General profile includes all TreatmentPlan scalar fields (including price/paid/balance) plus medical alert, clinical sessions, and appointments. The controller currently does not pass caller role to the service. | Preserve role-appropriate clinical profile data, but build a role-aware Prisma projection or split purpose-specific reads. Exclude plan amounts for Assistant; restrict Receptionist and Informaticienne to their approved patient-level workflows; never infer that all plan scalars are safe because the route is clinical. |
| `GET /sessions/patient/:patientId` | Each session includes `payments: true`, which returns all Payment scalar fields, including amount, method, and date; patient tokens are restricted to their own patient ID. | Project payment relations by staff role/flow, with no payment fields for Assistant and only approved fields for Receptionist or Informaticienne. Retain patient self-scope and confirm whether the documented patient contract requires payment relation data. |

## Data coverage by frame

This matrix is based on the current Prisma schema and backend modules. “Partial” means records exist but the frame’s workflow/definition is not represented as a first-class model.

| Frame(s) | Current source evidence | Coverage |
| --- | --- | --- |
| G1–G2, L5 | `Payment` has amount, payment method, date, recorder, and treatment-plan relation. | Payment recording and basic totals are supported. G1 shows amount presets and cash; Baridi Mob is marked as future. Above-balance and duplicate-submit behavior needs definition/guarding; G2 receipt number/snapshot persistence is missing. |
| G3 | No payment cancellation/request model or payment status/adjustment relation. | Missing; needs an auditable Receptionist request and Dentist counter-payment flow. Preserve the original payment and link a separately recorded counter-payment to it; exact request disposition controls remain to be confirmed. |
| G5 | `TreatmentPlan` has `totalPriceDA`, `totalPaidDA`, and `remainingBalanceDA`. | Current receivables and aging bands can be queried only after defining an approved aging anchor/date rule; balance-change history is not retained separately. |
| G6 | `Payment` history and treatment-plan balances exist. | An indicative patient-level allocation can be summarized; no future installment/due-date model exists, and the frame does not establish due dates. |
| G7 | Payment timestamps exist; no cash-session/opening-count/closing-count model. | Payment close can record counted amount only after defining session ownership and persistence; Dentist reconciliation requires new close data. |
| G8–G9 | No expense model. | Dashboard requires period totals, category aggregation, and recent-expense rows; expense entry is not supportable until expenses are stored and categorized. Add-expense form fields remain unconfirmed. |
| G10 | `WorkCategory` enum plus agreed `TreatmentPlan.totalPriceDA`. | Current schema has no priced act catalog or line-item price source. The Figma frame shows Acte/Catégorie/Prix columns but does not establish catalog create/edit behavior or versioning. |
| G11 | `TreatmentPlan` has an agreed total, category, notes, and progress summary; no quote status/history. | The screen reports presented and accepted estimates (example: 31/46, 67% over 30 days). Quote lifecycle, status-change history, and acceptance dates are missing, so the shown percentage cannot be derived reliably from current schema. |
| G12 | No receipt/invoice entity or document number. | Archive/search/reprint needs persisted documents or a stable snapshot strategy. |
| G13 | Treatment plan/session data can supply some care details; no care-sheet record/template mapping. | Partial; verify required fields and whether N3 Devis is the print template. |
| L1 | Existing `/analytics/daily-summary` returns appointment/queue metrics and Dentist-only daily revenue. | Partial daily summary only; not the full report landing page or range-based dashboard. |
| L2 | `ClinicalSession` has date/work/recorder; queue has chair timestamps. | Activity measures are possible; define productivity measures and staff attribution. |
| L3 | `Patient.isNewPatient` and `createdAt` exist. | New-patient counts/trends are possible; acquisition source/referral channel is missing. |
| L4 | `Appointment` has date and BOOKED/NO_SHOW/CANCELLED/COMPLETED status. | Absence/cancellation counts and rates are possible with an agreed denominator. |
| L5–L6 | Payments and treatment-plan balances exist. | Revenue and current receivables are possible; cancellation adjustments and historical aging need added data/definitions. |
| L7 | Treatment plans exist but have no estimate acceptance status/history. | Plan totals are possible; acceptance rates are not reliable without quote lifecycle data. |
| L8 | Patient created/updated times, appointments, and clinical sessions exist. | Returning activity can be derived, but “lost to follow-up” requires an agreed inactivity window and status rule. |
| L9 | Patient records contain names and telephone only, with no birth date, age, gender, address, or other demographic fields. | Demographic reporting is not supportable without defining and collecting allowed fields. |
| L10 | Queue records contain checked-in, entered-chair, and completion timestamps. | Wait-time measures are derivable; define whether to measure check-in-to-chair or another interval. |
| L11 | No satisfaction survey, NPS response, or quality-measure model. | Missing source data; do not manufacture a score from operational records. |
| L12 | No lab-order or stock-movement models in Prisma/backend. | Missing; requires the adjacent Lab/Stock feature data or an explicitly limited report. |
| L13 | No scheduled-report or export-history model. | Missing persistence and cadence/recipient decisions. |
| L14 | No saved report definition/query model. | Missing; builder dimensions, measures, allowed filters, and safe query rules need specification. |

### Report measure candidates and definition gates

These are implementation candidates derived from the current models, not approved report formulae. Confirm them against the Figma screens and clinic rules before using them as displayed KPIs.

| Report | Candidate source/measure | Definition gate or data gap |
| --- | --- | --- |
| L1 overview | Range-scoped headline values from the report families below. | Confirm which cards/charts and date comparison the overview contains; don’t reuse the daily-only endpoint as a complete range summary. |
| L2 activity/productivity | Count `ClinicalSession` by `sessionDate`; count queue `DONE` by queue date. | `ClinicalSession.recordedById` identifies the recorder, not necessarily the treating clinician. Define productivity denominator and staff attribution before ranking staff. |
| L3 new patients/acquisition | Patient cohort by `createdAt`, or appointment slots with `isNewPatientSlot`. | These are different events. `isNewPatient` later flips after treatment starts; acquisition/referral source is not stored. Choose the cohort event and don’t infer an acquisition channel. |
| L4 absences/cancellations | Separate counts of `NO_SHOW` and `CANCELLED` appointments by appointment date. | Confirm whether “absence” means no-show only or no-show plus cancellation, the denominator, and treatment of rescheduled appointments. Existing daily summary uses `NO_SHOW / (all - CANCELLED)`. |
| L5 revenue/categories | Sum payment amount by `paymentDate`, optionally grouped by payment method and the linked plan’s `workCategory`. | Confirm payment vs earned revenue semantics, period timezone, treatment of reversals, and whether BARIDI_MOB participates. Existing totals are collections, not necessarily recognized revenue. |
| L6 collection | Current `TreatmentPlan.remainingBalanceDA` and incomplete-plan count. | This is a current snapshot; aging buckets and historical progress need due dates or balance snapshots. Keep selected-period collections separate from current outstanding balance. |
| L7 plans/acceptance | Treatment plan count and agreed total by `startDate`/category. | No quote lifecycle or acceptance/rejection timestamps exist, so acceptance rate cannot be computed from current state. |
| L8 retention/lost patients | Returning activity from patient-linked appointments or clinical sessions. | Set the inactivity window, cohort date, and definition of “lost”; no explicit patient retention state exists. |
| L9 demographics | None from the current patient schema beyond non-demographic identifiers. | Define permitted fields and collection requirements first; names and telephone are not demographic dimensions. |
| L10 wait times | `enteredChairAt - checkedInAt` from queue items. | Confirm this interval matches the screen; exclude missing/negative intervals and define completed vs active queue rows. |
| L11 satisfaction/quality | None. | NPS/satisfaction requires survey responses and a defined instrument/date linkage; no response source exists. |
| L12 lab/stock | None from current schema. | Needs lab order lifecycle and/or stock movement data, potentially owned by adjacent modules. |

For charts and exports, use the same approved measure definition and period bounds. Empty/loading/tooltip states are presentation states and must not change the underlying result set.

## Role/access matrix to implement

| Capability | Dentist | Receptionist | Informaticienne | Assistant |
| --- | --- | --- | --- | --- |
| G1 payment entry | Yes | Yes | No | No |
| G2 receipt confirmation | Yes | Yes | No | No |
| G3 cancellation workflow | Validate request and record reason-required separate counter-payment; preserve original payment; “reason entered/ready” state | Submit reason-required cancellation request to Dentist; “reason entered/ready” state | No | No |
| G4 “Encaissements et historique” financial vault | Full access | Display restricted state | Display restricted state | Display restricted state |
| G5 balances/collections | Yes | Only the patient-level data explicitly required by G6 | No aggregate finance | No |
| G6 patient installment schedule | Yes | Yes | No | No |
| G7 Dentist cash close/reconciliation, G8–G10 expenses/profitability/acts catalog | Yes | No | No | No |
| G7 Receptionist payment close | Reconciliation available | Enter counted amount in DA; no reconciliation | No | No |
| G11 estimate tracking | Yes | No | Yes | No |
| G12 receipt/invoice archive | Yes | No | No | No |
| G13 care sheet preparation | Yes | No | Yes | No |
| L1–L14 reports, charts, exports | Yes | No | No | No |

Enforce this matrix on the backend for every read and mutation. Navigation visibility and a restricted-state screen are presentation behavior, not authorization. Keep individual amounts within the Receptionist’s patient/payment workflow and keep aggregate reports and cash reconciliation Dentist-only. The Figma copy explicitly distinguishes the counted amount entry from reconciliation.

### Proposed API boundary (design proposal, not Figma-confirmed endpoint names)

| Capability | Suggested endpoint boundary | Authorization and response constraint |
| --- | --- | --- |
| G1 payment record | `POST /payments` | Dentist/Receptionist; validate patient-plan ownership and amount; support the visible presets and active cash method; return the individual payment and receipt reference, never clinic-wide totals. Do not activate Baridi Mob from this frame. |
| G2 receipt | `GET /receipts/:id` after payment confirmation | Dentist/Receptionist; return the stable numbered receipt snapshot for the individual payment and print through the N3 A5 receipt template. |
| G12 archive | `GET /receipts` with validated search/page filters | Dentist-only per the shown frame; support receipt/document identifier, patient, and date search. Reprints must use the stored snapshot and must not change payment history. |
| G3 cancellation | `POST /payments/:id/cancellation-requests`; Dentist-only validation and counter-payment action linked to the request/original payment | Receptionist can submit a reason-required request for Dentist validation; Dentist can record a reason-required, separate counter-payment. Preserve the original payment. Post-submission approval/denial controls and how an approved counter-payment updates balances remain unconfirmed. |
| G5/G6 balances | Dentist-only clinic receivables query with aging bands; separate patient-scoped indicative schedule/payment query for Dentist/Receptionist | Receptionist responses contain only the selected patient’s individual payment/schedule details, not clinic-level sums or report aggregates. Keep aging bands in Dentist-only clinic scope. |
| G7 cash count | Receptionist mutation accepting a dated counted amount and transmitting the declaration; separate Dentist-only reconciliation read/action | Do not return expected cash, variance, or reconciliation status from the Receptionist mutation response. Dentist reconciliation reads the movement ledger and submitted count. |
| G8–G10 cash/expenses/catalog | Dentist-only cash-session, expense, profitability, and priced-act operations | Validate DA amounts and date ranges server-side; expose G8 period totals, category breakdown, and recent-expense rows from consistent scoped data; define G9 as revenue minus expenses; expose G10 Acte/Catégorie/Prix catalog rows. Keep cash reconciliation inputs separate from expense CRUD and report queries. |
| G11/G13 plans and care sheets | Purpose-specific plan/estimate and care-sheet endpoints | Dentist/Informaticienne. Avoid granting Informaticienne access to `GET /payments/patient/:patientId`; project `GET /treatments/patient/:patientId` to fields required for the plan/care workflow. |
| L1–L12 reports | Typed report endpoints, for example `/reports/:reportKey?from=&to=` | Dentist-only, allowlisted report keys and validated dates/filters. No arbitrary query fragments or caller-selected model/field names. |
| L13 schedules/exports | Dentist-only schedule CRUD and export-job/history endpoints | PDF/CSV choices are confirmed; cadence, delivery, recipients, history, and remaining format behavior are unresolved. Enforce Dentist access on both job creation and downloaded result. |
| L14 custom reports | Dentist-only saved-definition CRUD and execution endpoint | Server-side allowlist of dimensions, measures, filters, and aggregation; return only the approved fields and supported chart data. |

These paths separate patient-level reception work from clinic-wide financial reporting and prevent a frontend role toggle from becoming the authorization mechanism. Endpoint names and detailed payloads need API review before implementation.

## Data/API work needed

1. **Payment ledger and cancellation:** retain the current payment record as the source of truth; add a cancellation-request/adjustment record with requester, required reason, status, reviewer, timestamps, and a link to the original payment. Support the shown Receptionist request and Dentist counter-payment states, including the reason-entered “Prêt” state. Figma says the original versement remains in the journal and the contre-versement is recorded separately. Do not hard-delete or overwrite a posted payment. Confirm the request disposition control and how a counter-payment affects plan balances and reports.
2. **Receipt/invoice archive:** issue a stable unique number after successful payment, store the exact payment/plan snapshot needed to reproduce the document, and allow authorized reprints. Keep printable layout separate from financial calculations.
3. **Cash session:** represent open/closed status, opening float, payment and expense movements, expected close, counted close, variance, and closing staff/timestamp. Define whether non-cash methods participate in the cash drawer total.
4. **Expenses:** provide the shown Add expense action, category breakdown, period total, and recent-expenses table. Record integer DA amount, category, date, description/object, recorder, and optional supporting-document reference. Define payee, attachment, edit/void behavior, validation, and whether expense entry is limited to a currently open cash session; these form details are not visible in the inspected frame.
5. **Acts and estimates:** decide whether G10 extends the existing work-category/treatment-plan data or needs a priced catalog entity. Track estimate status and acceptance for G11 without duplicating the treatment plan’s agreed price.
6. **Reporting:** add validated, role-protected report queries with explicit date ranges and definitions. Reuse the same query/calculation functions for on-screen charts, tabular totals, and exports so they cannot disagree.
7. **Print/export:** implement the 12 named N3 templates with their Figma page formats, plus G2 receipt confirmation, G12 receipt/invoice archive, and G13 care-sheet output. Define clinic identity, document number, date, patient/plan details, DA formatting, and reprint/export behavior. Resolve whether G13 uses the N3 Devis template or a separate care-sheet template.

### Persistence outline for review (no schema changes made)

| Record area | Minimum durable information | Invariant to preserve | Still undecided |
| --- | --- | --- | --- |
| Payment adjustment | Original payment, requester, reason, request/review timestamps, reviewer, outcome, and adjustment amount or reversal link. | Never erase or silently rewrite the original payment; apply any approved balance reversal exactly once. | Final outcomes and whether approval creates a reversing ledger entry or marks the payment void. |
| Receipt/invoice | Stable document number, source payment/plan, template type, issue time, and a snapshot of all rendered values. | Reprint must reproduce the issued document even if patient or plan details later change. | Invoice relationship to receipts, numbering scope, and correction policy. |
| Cash session and count | Session owner/open-close times, opening float, eligible movements, Receptionist's dated declaration/count and transmission time, and Dentist reconciliation metadata. | Expected amount/variance are only exposed to Dentist; count entry never changes the payment ledger. | One session per day vs multiple sessions, cash-only movement rules, and who opens a session. |
| Expense | DA amount, category, occurrence date, description/payee, recorder, and void/correction history. | Corrections remain auditable and period reports use the chosen effective-date rule. | Attachment storage, category list, editing, and whether a cash session is required. |
| Priced acts and estimate lifecycle | Versioned act price/catalog data if approved; estimate status and status-change history if acceptance rates are required. | Preserve the agreed plan price as a snapshot; later catalog price changes must not rewrite existing plans. | Whether G10 catalog rows and G11 estimates are separate records or extensions to existing treatment plans. |
| Report definition/schedule/run | Saved allowlisted definition, creator, schedule settings, run time/range, format, status, and output reference if retention is required. | Validate definitions server-side; execute with Dentist authorization; make failures and retry outcomes auditable. | Delivery channel, frequency, timezone, retention, and whether output is a snapshot or regenerable result. |

This is a review checklist for a later schema/API design pass. It intentionally does not settle Figma-unknown relationships, cardinalities, or lifecycle states.

## Delivery order

1. Confirm the detailed screen fields, cancellation lifecycle, report formulas, date/time zone, and full export/scheduling behavior from Figma and product rules.
2. Define Prisma schema changes and API contracts for payment adjustments, receipts, cash sessions, expenses, catalog/estimates, and reporting. Add backend role checks and response-shape protections across payment, treatment, patient-profile, and session-history routes.
3. Implement G1–G6 and G12 payment workflows, including both-role receipt confirmation and audit history.
4. Implement both G7 role variants together: Receptionist counted-amount submission with no reconciliation fields, and Dentist reconciliation/close. Then implement G8–G10 cash, expense, profitability, and priced-act workflows against the correct ledger scope.
5. Implement G11/G13 plan and care-sheet workflows using the shown Dentist/Informaticienne access.
6. Implement L1–L14 reports using reusable frontend chart components that cover the 27 Figma chart families, including tooltip/empty/loading/data-available states; add exports and the N3 Rapport mensuel template, then verify the full role matrix and generated print output.

## Acceptance checks

### Frame-level verification checklist

This checklist turns the verified frame titles, roles, and visible copy into testable outcomes. Controls or formulas marked unresolved must be verified from the detailed Figma screen or an approved product definition before being treated as final.

| Frame | Verify | Still needs confirmation/data |
| --- | --- | --- |
| G1 | Receptionist frame visibly provides “Montant reçu” and V1/V2/V5/V10 presets; Dentist/Receptionist can save a payment against the correct patient/plan and see resulting remaining balance. | Preset-to-field behavior, custom-amount validation, over-balance/retry/concurrency behavior, exact date/note fields, and recorded-by display. Baridi Mob stays future until product scope changes. |
| G2 | Dentist/Receptionist can confirm a posted payment and print its numbered receipt through the N3 A5 receipt template, preserving the original payment values, method, new balance, timestamp, and clinic signature/seal area. | Numbering scope and remaining precise document fields. |
| G3 | Receptionist submits a reason-required request to the Dentist; Dentist validates and records a reason-required counter-payment. Preserve actor/time/payment audit history and record the counter-payment separately from the original payment. | Post-submission approval/denial controls and exact counter-payment balance/report treatment. |
| G4 | Dentist can open “Encaissements et historique”; Receptionist, Informaticienne, and Assistant receive the restricted state. Receptionist can still use G1/G2/G6 and the G7 count declaration. | Exact aggregate card/table fields and interactions in the Dentist vault. |
| G5 | Dentist can inspect outstanding balances in the exact Figma bands “0–30 j,” “31–60 j,” “61–90 j,” and “Plus de 90 j.” | Aging anchor/date semantics, treatment of partial payments, historical snapshots, sorting, and exact row fields. |
| G6 | Dentist/Receptionist can review an indicative patient-specific allocation including intermediate payments, without clinic aggregates. | Whether future installments are obligations or only guidance; due-date rules and payment-plan edits. |
| G7 (Dentist) | Dentist sees the “Attendu,” “Compté,” and “Écart” values and a “Clôturer” action. | Session ownership/cardinality, eligible movement rules, variance sign convention, and whether reconciliation is distinct from closing. |
| G7 (Receptionist) | Dated declaration shows “Montant compté” and “Transmettre au Dentiste”; persist and acknowledge the submitted count without exposing expected cash, variance, or reconciliation status. | Submission confirmation state, cash-session ownership, and whether multiple declarations are allowed. |
| G8 | Dentist can use “Ajouter une dépense” and review period totals, category breakdown, and dated recent-expense rows. | Add-expense form fields/validation, complete category set, edit/void rules, and payee/attachment fields. |
| G9 | Dentist sees income, expenses, and profitability for one selected period using shared calculation results. | Recognized-income semantics and treatment of reversals/expense dates. |
| G10 | Dentist can review clinic-act rows with Acte, Catégorie, and price information. | Whether the catalog is editable in this screen, create/edit controls, versioning, effective dates, and exact price/act fields. |
| G11 | Dentist/Informaticienne can review estimate status breakdown and an accepted/presented summary for a defined period. | Status names/transitions, denominator treatment for withdrawn/revised/expired quotes, acceptance-date rules, and persistence model. |
| G12 | Dentist can search the archive by receipt, date, or patient and reprint without changing payment history. | Invoice/receipt relationship, correction policy, and exact row actions. |
| G13 | Dentist/Informaticienne can select Patient, Acte, Date de la séance, and Organisme, then use “Préparer le document.” | Field validation/options, saved-document behavior, and whether the Devis template is reused. |
| L1 | Dentist sees the report overview for the selected period and its no-data state when appropriate; visible target copy includes “Cible : 40 %”. | Which metric the target qualifies, denominator, period, comparison behavior, exact cards, and default period. |
| L2 | Dentist sees agreed activity/productivity measures and chart states, including the “Temps gagné estimé” KPI; the visible example is 72 minutes. | Whether the sample is illustrative, formula/source events, denominator, and treating-clinician attribution. |
| L3 | Dentist sees the “Objectif de nouveaux patients” and “Origine des nouveaux patients” views; visible examples include a 40% minimum target and 112 new patients over 90 days. | Whether counts/period are live or illustrative, cohort event and denominator, target configurability, and acquisition-source data. |
| L4 | Dentist sees an absence count, a rate trend, and comparison with the visible 25% reference; the frame includes the 85 absences/483 appointments sample. | Meaning of absence, denominator, appointment-status/rescheduling treatment, and whether the 25% reference is configurable or policy. |
| L5 | Dentist sees collections by period and care type, with revenue trend and category views; the visible November range is closed at 25/11 and December is not started. | Revenue semantics, timezone, reversal treatment, and exact mapping from plan/work category to care type. |
| L6 | Dentist sees current receivables/collection progress with 0–30, 31–60, 61–90, and over-90-day age bands. | Aging start date, treatment of partial payments/credits, and historical snapshots. |
| L7 | Dentist sees the 30-day presented/accepted/started/completed estimate funnel and accepted/presented percentage. | Quote lifecycle timestamps, denominator treatment, and rules for withdrawn, revised, expired, or duplicate quotes. |
| L8 | Dentist sees the “Rétention des nouveaux patients” and “Patients perdus de vue” views. | Retention cohort/event/window, inactivity threshold, and “lost” definition. |
| L9 | Dentist sees the “Pyramide des âges” and “Patients par commune” views with approved, sourced demographic data. | Age-band boundaries, commune source, grouping/ranking, and collection rules. Current schema has no age/birth-date or commune field. |
| L10 | Dentist sees “Répartition des temps d’attente” and average wait time; the visible sample is 19 minutes. | Check-in-to-chair vs other interval, aggregation method, and incomplete/invalid rows. |
| L11 | Dentist sees “Satisfaction des patients”/NPS with response count and a 90-day period. | Survey source, question/score instrument, NPS calculation, response eligibility, and privacy rules. |
| L12 | Dentist sees “Délais des laboratoires” and “Articles à surveiller”; the design sample says three articles need attention before the next order. | Turnaround start/end events, stock-watch threshold, lab-order and stock-movement sources. |
| L13 | Dentist can select a report, period, and format, choose a recipient-related field, and invoke “Exporter”; PDF is for printing and CSV for further data work. | Recipient control/values and delivery channel, schedule cadence, export history/retention/retries, and all selector options. |
| L14 | Dentist can select an indicator, dimension, and chart type and see a preview. | Full option lists, filters/date range, grouping/sorting, save/run behavior, and data-granularity rules. |

### Endpoint-level RBAC verification matrix

Verify direct requests with each role token; hidden navigation and client-side restricted views do not count as evidence.

| Endpoint/surface | Dentist | Receptionist | Informaticienne | Assistant | Patient token |
| --- | --- | --- | --- | --- | --- |
| `POST /payments` | Allow | Allow | Deny | Deny | Deny |
| `GET /payments/patient/:patientId` | Allow | Allow, patient-level only | Deny | Deny | Deny |
| `GET /payments/totals` | Allow | Deny | Deny | Deny | Deny |
| G5 receivables and Dentist G7 reconciliation | Allow | Deny | Deny | Deny | Deny |
| G7 Receptionist count-declaration submission | Not part of this operation; read the submitted count through Dentist reconciliation | Allow; return submission acknowledgement only, with no expected total, variance, or reconciliation status | Deny | Deny | Deny |
| G7 Dentist reconciliation/close | Allow | Deny | Deny | Deny | Deny |
| G8–G10 expenses, profitability, priced-act operations | Allow | Deny | Deny | Deny | Deny |
| G11/G13 plan and care workflow | Allow | Deny | Allow only approved plan/care fields | Deny | Deny |
| `GET /treatments/patient/:patientId` | Allow for plan/payment workflows | Allow only G6 patient-level fields | Allow only G11/G13 fields | Deny | Allow for own patient only, if retained by contract |
| `GET /patients/:id` | Allow clinical profile and needed finance fields | Allow clinical profile and only reception workflow amounts | Allow clinical profile and approved G11/G13 fields | Allow clinical profile, no payment/plan amounts | Deny |
| `GET /sessions/patient/:patientId` | Allow | Allow, with patient-level payment projection | Allow, with approved plan/care projection | Allow clinical session data, no payment fields | Allow own session only |
| L1–L14 reports, schedules, saved definitions, and exports | Allow | Deny | Deny | Deny | Deny |

“Allow” means both the status code and the response projection must match the listed scope. Where a shared route serves multiple frames, verify allowed roles receive only the projection required for that frame.

- Each G/L frame has a real route/view rather than a placeholder and matches the Figma role shown for that frame.
- A payment updates the treatment-plan balance atomically, rejects or explicitly handles above-balance amounts, and creates one stable receipt; retries cannot silently create duplicate receipts/payments, including concurrent submissions.
- A cancellation request requires a non-empty reason, is auditable, and cannot erase the original payment history.
- Cash close reconciles eligible movements and records a variance without mutating the payment ledger.
- Expense totals and profitability use the same scoped date range and currency units as the screen.
- Non-Dentist users cannot retrieve report aggregates or Dentist-only cash data by calling endpoints directly; G4 visibly communicates the restricted state.
- Role restrictions also hold through indirect patient/session responses: Receptionist gets only individual payment/schedule fields required by G1/G6, Informaticienne only approved G11/G13 plan/care fields, Assistant no payment or plan amounts, and patient tokens only their own scoped records.
- Report calculations, filters, charts, tables, scheduled exports, and print output agree for the same selected range.
- Report pages expose the period selector and the shared no-data state; the state does not display stale chart totals from another range.
- Finance/report charts use reusable components for the required Figma chart families and cover loading, empty, tooltip, and data-available states.
- All 12 named N3 print templates render at their specified page format; receipt/invoice/care-sheet data matches its source record and reprints preserve the original document snapshot.
- G11/G13 remain available to the Informaticienne without granting general payment totals or L-report access.

## Open decisions before coding

### Readiness gates

| Gate | Must settle before | Decision still needed |
| --- | --- | --- |
| Payment correctness | G1–G3 implementation | Above-balance behavior, duplicate/concurrent submission handling, cancellation outcome, and balance reversal semantics. |
| Cash and expenses | G7–G9 reconciliation/profitability | Session ownership/cardinality, cash-eligible methods, expense correction rules, and period/effective-date treatment. |
| Catalog and plans | G10–G11 acceptance reporting | Whether priced acts are versioned, estimate status lifecycle, and how accepted plan totals are snapshotted. |
| Report semantics/data | L1–L12 values and charts | Approved measures, denominators, time zone, cohorts, and source data for satisfaction, demographics, and lab/stock. Unsupported measures need their source data and approved calculation before population. |
| Custom and scheduled reports | L13–L14 execution/export | Schedule cadence/destination/format, custom field allowlist, patient-level data restrictions, and output retention. |
| Print documents | G2/G12/G13 and N3 templates | Document fields/numbering and correction rules, plus whether G13 maps to Devis or needs a separate care-sheet template. |

### Provisional defaults (assumptions, not Figma-verified)

These defaults let the plan proceed without inventing evidence. They are proposals, not accepted clinic policy or exact visual specifications. If implementation is later authorized, confirm them with the product owner or replace them after Figma review.

| Area | Provisional default | Remaining uncertainty |
| --- | --- | --- |
| G1 payment entry | Dentist and Receptionist use the same patient-scoped form. Accept positive integer DA amounts up to the remaining plan balance; reject over-balance submissions. Keep only Espèces active; Baridi Mob remains disabled. Use an idempotency key and an atomic plan-balance update. | Dentist-specific controls, custom amount step, validation copy, and duplicate/concurrency UX are not known. |
| G2 receipts and G12 archive | Issue one immutable A5 receipt snapshot per committed payment, with a stable clinic-scoped sequence number. Reprints reproduce the snapshot. Treat invoices as separate plan-level documents linked to the patient/plan, not as replacement receipts. | Number format, exact fields, and invoice relationship remain guesses. |
| G3 cancellation | Receptionist submits a reason-required request (`PENDING`). Dentist approves or rejects with a required reason. Approval creates a separately linked negative ledger adjustment; rejection leaves the original payment and balance untouched. Never delete or rewrite the original. | Exact Figma disposition controls and whether the contra-payment is a cash refund or accounting adjustment are unverified. |
| G5/G6 receivables and schedule | G5 is Dentist-only. Until due dates exist, age an outstanding plan balance from `TreatmentPlan.startDate`. G6 is an indicative patient-only allocation with no promised due dates; keep it separate from formal installments and clinic totals. | The aging anchor is a temporary proxy and may misstate debt age; partial-payment allocation rules remain open. |
| G7 cash close | Assume one cash session per clinic per local day. Receptionist submits a dated count; only Dentist sees expected, counted, variance, and close action. Expected cash = opening float + posted cash payments − cash expenses; exclude Baridi Mob. Define variance as counted − expected. Corrections create superseding audit entries. | Session ownership, multiple shifts, opening float, expense timing, and variance sign are not Figma-confirmed. |
| G8/G9 expenses and result | Require amount, occurrence date, category, and description; payee/attachment optional. Correct mistakes with an auditable void/replacement. For a selected range, use payment-date collections less linked counter-payments, minus expense occurrence-date totals. | Category list, expense form fields, and whether “recettes” means collections or recognized revenue need approval. |
| G10/G11 acts and estimates | Keep G10 read-only in this scope, backed by a versioned priced-act catalog. Use estimate states `DRAFT`, `PRESENTED`, `ACCEPTED`, `REJECTED`, `WITHDRAWN`, and `EXPIRED`; preserve each presented version. Provisional acceptance rate = accepted presented versions ÷ unique presented versions in the selected cohort. | G10 edit controls, status names/transitions, date cohort, and denominator treatment are unknown. |
| Report date handling and formulas | Use clinic-local dates with inclusive `from` and exclusive next-day `to`; default to the current month and compare with the immediately preceding equal-length period. Treat L5 revenue as collected payments grouped by payment date and plan category, net of counter-payments. | Exact period defaults, comparisons, timezone, revenue semantics, and category mapping need confirmation. |
| L2–L8/L10 measures | Use current session/queue data for L2; provisionally retain the backend estimate of 18 minutes per callback for “Temps gagné.” Define L3 new-patient cohort by `Patient.createdAt` and show acquisition source as unavailable. For L4 use `NO_SHOW / (all appointments − CANCELLED)`. L6 uses current outstanding balance; L8 uses a 90-day return window and 180-day inactivity for “lost”; L10 uses `enteredChairAt − checkedInAt`, excluding missing/negative intervals. | These formulas/windows are proposals; Figma examples do not establish them. L6 still needs an approved aging anchor. |
| L9/L11/L12 unsupported data | Do not fabricate demographic, NPS, lab-turnaround, or stock-watch values. Show an unavailable/empty state until approved source fields/models exist. If sources are added, use birth date/commune for L9, explicit survey responses for L11, order/received timestamps for lab turnaround, and reorder thresholds for stock watch. | Source availability, collection/privacy rules, and exact calculations remain undecided. |
| L13/L14 exports and builder | Support PDF for print and CSV for analysis. Schedule monthly exports in the clinic timezone to an in-app export history; do not send files externally until a delivery channel and recipients are approved. L14 is Dentist-only and permits aggregate allowlisted dimensions/measures, never arbitrary query input or patient-identifiable rows. | Figma’s frequency/destination/recipient controls, retention, and full option lists remain unknown. |
| Charts and print library | Build reusable chart primitives and map the visible report concepts onto them. Preserve the stated target of 27 chart families and the 12 named N3 templates; G13 is provisionally a separate A4 care-sheet output, not a thirteenth N3 template. | The exact 27-family inventory, per-frame mapping, template layouts, and G13 destination cannot be completed accurately without the source frames. |
| Financial access | Keep clinic-wide financial vault, cash reconciliation, expenses, and L1–L14 Dentist-only. Keep Receptionist access patient-scoped for G1/G2/G6 and count submission only in G7. Limit Informaticienne to approved G11/G13 fields; Assistant gets no payment/plan amounts. Enforce at API and response-projection layers. | Exact G11/G13 amount fields and patient-token payment contract remain unverified. |

### Decision source and next review

| Question group | Resolve from | Concrete review/decision |
| --- | --- | --- |
| Visible controls and states: Dentist G1 differences; G3 request disposition; G4 vault fields; G8 expense form; G10 catalog actions; G12 archive row actions; G13 document output; complete L13/L14 controls and the full chart/template inventory | Figma detail, including variants/prototype destinations | Inspect the named frames and variants at readable scale; record exact labels/options/actions and distinguish example data from field definitions. The current local browser and web fetch could not open the file, and there is no local design export in the repository. |
| Payment amount, duplicate/concurrent submission, cancellation outcome, counter-payment balance/report effects, receipt numbering and correction rules | Product/API/data decision, informed by Figma where it shows a state | Approve invariants for over-balance handling, idempotency, request outcomes, ledger adjustment, document numbering, and correction before schema/API design. |
| Cash sessions, eligible movements, Baridi Mob inclusion, expense correction/effective-date rules | Product/clinic operations decision, informed by G7/G8 | Define session owner/cardinality, opening float, counted-close ownership, eligible tender types, expense correction and date policy. Figma provides visible roles and fields but not the ledger rules. |
| Report formulas, time zone/date bounds, cohorts, denominator/status treatment, and source data for satisfaction, demographics, laboratory, and stock | Product/data-owner decision plus source-model review | Approve each measure and source; add or identify required data before claiming unsupported metrics. Figma charts and sample values do not establish these calculation rules. |
| Scheduled export cadence, delivery destination, recipient rules, retention/history, and L14 patient-level data limits | Figma detail for visible options; product/security decision for delivery and data scope | Verify visible selectors/actions in L13/L14, then approve delivery, retention, recipient authorization, and allowed data granularity. |
| G13 output-to-template mapping and N3 document fields | Figma detail plus clinic document requirements | Inspect the “Préparer le document” destination and N3 layouts; confirm whether a separate care-sheet template exists and approve required clinic/document fields. |

