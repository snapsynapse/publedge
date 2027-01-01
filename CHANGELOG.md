# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Not all v0.1.0-pre history is versioned separately; early drafting work was compressed into a single prerelease entry below. Subsequent releases are tracked individually.

## 1.0.0 - 2026-12-31

Distinguish draft, issuance and operative effect. Keep the extension and its dependent records outside September answers. The two legislature identity links are withdrawn without replacements. A digest establishes byte identity only. Preserve all seven held reviews and leave human dates unchanged. Read the Colorado cure provision as a conditional enforcement power of the Attorney General. The timing amendment alone establishes no enforcement status. Keep the two federal examples for structural validation only. See [migration and edition limits](RELEASE_NOTES-v1.0.0.md).

## Unreleased

Source admission, per-kind evidence, and qualified legal uncertainty. The protocol specification remains v0.2.0 and the Obligation-First record contract remains v0.6. Current provider-specific package, MCP Registry, Git tag, and GitHub Release observations are recorded in `design/publication-state.json`.

### Added

- Add the `unresolved` instrument status, a PubLedge addition for a present legal state that retained sources cannot support. It requires a `status_unresolved` block (since, last evidenced status, open question, retained evidence paths, last source check). The temporal evaluator reports each unresolved record, fails on a missing or misdated block or missing evidence file, and fails again when the source check is more than 90 days old. Obligation-First projections map it, and duties created by the instrument, to unknown operative and enforcement status. The record page summary and `record.json` expose the block.
- Mark the Doctronic RMA (`us-ut-oaip-rma-2025-002`) `unresolved` from 2026-10-24, last evidenced `enforcing`, with a successor admission receipt bound to already-retained sources. The initial term, legal dates and `last_verified` are unchanged; this records the evidence gap tracked in issue #29 and does not resolve it.
- Correct verification-guide metadata to claim source-to-current-manifest consistency, with a separate source/generated guide binding that preserves historical package/provider snapshots.
- Add a synthetic RUML rulemap publication example (`reference/RUML-PUBLICATION-EXAMPLE.md`) over the reviewed Obligation-First RUML fixture, pinned by commit and file-byte hash. It keeps model publication, model approval and authoritative legal issuance as separate events and adds no record, field, Determination or tooling.
- Add an offline Doctronic four-checks exercise using retained agreement clauses and explicit initial-term/current-status limits; no legal record or verification date is changed.

- Add a frozen legacy-unreviewed admission inventory, per-change admission receipts bound to retained primary source bytes, a `check:admission` gate in `verify:ci`, `prepack`, and MCP server startup, and admission tests. No legacy record is certified as reviewed; admission evidence and retained bytes stay out of the generated site and the npm package.
- Add source-controlled publication state with dated npm, MCP Registry, tag, and release snapshots, plus tests and evals that retain independent provider evidence through partial publication.
- Add per-kind evidence inputs (`pub:evidence_inputs`, `admission_status`, `evidence_type`, `pub:source_review_state`) to every Obligation-First record, with regression coverage for the evidence boundary. A reviewed mapping input cannot promote a record whose native instrument or obligation definition remains legacy-unreviewed.
- Retain D. Colo. ECF 24, the Utah HB 452 enrolled bill, and the Doctronic signed agreement, outcomes report, FAQ, and pilot page as admission sources, with source-specific regressions.
- Add admission receipt succession: a successor receipt embeds the accepted receipt verbatim, reviews only units changed since it, and must carry forward its unresolved items. Accepted receipts become immutable; the base-commit check rejects a rewritten receipt. `prepare-source-admission.js --supersede` prepares a successor packet, and Obligation-First evidence inputs read unit reviews through the lineage.
- Retain the Legion and ElizaChat signed agreements (with OCR review snapshots), the OAIP authorized-pilots register and pilot pages, the OAIP home page, and the Utah SB 149 bill-status page as admission sources.

### Changed

- Compare temporal findings against the exact pre-change commit in engineering CI, blocking new or changed findings and deletion of unresolved records. Existing findings remain visible in logs, GitHub warnings and summaries; strict full-corpus and scheduled temporal verification still fail while those findings remain unresolved.
- Enforce the generated `record.schema.json` with Ajv (JSON Schema 2020-12); generated records now carry `source` and an `admission` block limited to status and limits.
- Move EveryAILaw term and obligation anchors into the mapping index as source-owned fields with a related-not-equivalent relation, source URL, locator, and qualification, replacing the hardcoded special case in the Obligation-First export. The mapping parser now fails on malformed or duplicate entries.
- README and current guides link to provider observations; `agents.json` and `/.well-known/mcp.json` render the independently evidenced install identity and any actual source candidate.
- CI checks out full history so receipt retention is compared against the pull-request base or prior push head.
- Correct the nine overdue Utah records (issue #3) and six linked obligation files against retained sources, under agent source-consistency receipts: enacting-bill citations, sunset and term-ceiling history, vote and introduction rows, sponsors and titles, statutory versus proposed disclosure triggers, RMA cure periods, phase thresholds, reporting clocks, forbearance scope, and dead official URLs. Unconfirmed facts are qualified rather than asserted. After human review and approval by Sam Rogers, the nine records' `last_verified` is renewed to 2026-09-23 under human review receipts.
- Correct the Utah SB 226 instrument Summary against the retained enrolled bill (conjunctive on-request content, safe-harbor alternatives and regulated-services branch, the individual regulated-occupation actor, the complete high-risk definition, timing, and the underlying-violation boundary of §13-75-102) under an agent successor receipt that embeds the 2026-09-24 human-reviewed receipt. `last_verified` stays 2026-09-23 and is not renewed.
- Add an `obligation_qualification` field to two mapping entries; it appears in `api/v1/mappings.json`.

### Fixed

- Isolate verification exit-code regressions from aging live-corpus dates by refreshing review dates only in disposable test fixtures; source review dates and production freshness checks are unchanged.
- Reconcile protocol frontmatter/identifier guidance, verification workflow and cadence documentation, and contributor examples with the current schemas and implementation (2026-10-15). This is documentation maintenance; protocol/package versions, legal statuses, review dates, and runtime behavior are unchanged.

- Judge record-page freshness badges and homepage countdowns against the risk-based review cadence, shared with `verify.js` through `scripts/lib/verify-policy.js`; records past cadence read "review overdue" and generated HTML stays deterministic.
- In the Obligation-First projection, an obligation created by a draft or proposed Term takes that Term's lifecycle instead of the shared obligation definition's generic values, so a draft JIA duty no longer projects as potentially binding.
- Records projected from a `publedge-original-draft` instrument cite the draft's canonical PubLedge URL and section headings as source and locator, instead of the authority page and the interpreted statute.
- Record the Doctronic RMA's permission wording and forbearance condition as written, keep OAIP's May 2026 outcomes report as an operational observation rather than an issued term, and retain the September 2026 FAQ as a dated source conflict rather than an amendment. Legal status, term dates, and `last_verified` are unchanged.
- Replace the asserted SB 24-205 enforcement stay with the ECF 24 conditional restraint and set `operative_status` and `enforcement_status` to explicit `unknown` on the instrument and its derived Obligation-First records; lifecycle, dates, and identifiers are unchanged.

## v0.2.5 - 2026-09-12

### Fixed

- Remove unsupported nationwide uniqueness and comparative-comprehensiveness claims from the Utah SB 149 and HB 452 reference records while retaining source-supported descriptions of their Utah provisions.
- Bind both wording corrections to the retained enrolled Utah Legislature source bytes through per-unit source-admission receipts. Legal status, effective dates, and `last_verified` remain unchanged pending human currentness review.
- Bind deterministic admission and Obligation-First evidence tests to the current accepted receipt inventory without weakening the dedicated future-date rejection boundary.

## v0.2.4 - 2026-09-12

### Fixed

- Keep packaged README guidance and current public guides free of mutable publication-status labels. Package and protocol versions remain explicit; provider-specific npm, MCP Registry, Git tag, and GitHub Release observations live in the independently validated publication state and can differ by channel.
- Bind the current npm 0.2.3 artifact, Git tag, and GitHub Release to dated provider evidence while retaining the MCP Registry's verified 0.2.2 state. Regression tests reject fabricated provider publication and mutable packaged labels.

## v0.2.3 - 2026-09-08

Maintenance patch for MCP consumer guidance and source fidelity. The protocol specification remains v0.2.0 and the Obligation-First record contract remains v0.6.

### Added

- Add a bounded manual source-maintenance collector, durable review queue, fail-closed persistence and recovery behavior, stable issue-evidence deduplication, and injected-source tests. Inaccessible sources and unresolved findings remain explicit; successful collection does not renew record dates or legal status.
- Pin the accessibility scan action by commit with a fail-closed major policy and retain the dated 160-route audit evidence.

### Changed

- MCP `initialize` and `server/discover` now return the same guidance for bundled snapshot limits, provenance fields, unknown values, draft and demonstration records, reliance scope, and native PubLedge record shapes.
- The package includes the neutral ElizaChat source-review receipt alongside the corrected demonstration remap.

### Fixed

- Correct the ElizaChat cure procedure to keep immediate Schedule A incident reporting separate from the 24-hour harm-reporting rule, start Phase One without an added approval condition, require written approval for subsequent phases, and retain the agreement's good-faith cure qualifications.
- Add source-specific regressions for the reporting trigger and clock, phase condition, cure qualifications, and review receipt. Final-section extraction now handles `Sources` at end of input.
- Correct shared matrix, timeline, breadcrumb, and navigation rendering so the 160-route major accessibility gate completes with no confirmed violations, incomplete candidates, or route errors; cover explicit light and dark theme behavior for the affected patterns.

## v0.2.2 - 2026-09-06

- Correct SB25B-004 commencement independently of signature and requirement dates.
- Qualify predecessor history and preserve explicit unknown enforcement evidence.
- Add exact-record F14 regression checks; protocol specification remains v0.2.0.

## Scope verification included by v0.2.2

This scope-verification work was already present at the v0.2.2 tag and remains part of that release history.

### Scope verification
- Add adopter-owned scope inventories and exact continuity baselines before fingerprint verification or rewrite. Recognition remains independent from coverage; unknown does not mean zero.
- Require the OF v0.6.4 evaluator through an exact checker revision when adopting this change in CI. These repository checks do not change the published MCP runtime or package version.


## [0.2.1] - 2026-08-04

MCP release-identity correction following exact-tarball consumer verification.

### Fixed

- MCP `initialize` and `server/discover` now derive `serverInfo.version` from `package.json` instead of reporting the stale literal `1.0.0`.
- Source and installed-package evals now fail when either MCP handshake version diverges from the npm and MCP Registry package version.
- Public-claim evaluation now models the protocol specification and MCP package as separately versioned surfaces, preserving protocol `v0.2.0` while releasing MCP server `v0.2.1`.

## [0.2.0] - 2026-08-04

Obligation-First v0.6 adopter and drift-prevention release. This is a minor release because the pre-1.0 public projection contract changes materially.

### Changed

- Migrated all 130 published Obligation-First records to the released v0.6.0 schema and naming profile, including explicit authority roles, lifecycle and enforcement posture, editorial-versus-source text, jurisdiction shapes, stable native identifiers, and relation semantics.
- Added explicit `of:Party` records for agreement participants and kept those identities distinct from government Authorities.
- Corrected superseded and sunset content so it no longer claims routine enforcement without a separately modeled residual obligation.
- Clarified that PubLedge `of:Determination` records represent evidenced administrative issuance, not adjudication. Issuance records now require an official source and enacted date, carry the target instrument's jurisdiction, decide no allegations, and are omitted for proposed or draft instruments.
- Removed issuance, enacted, and effective assertions from the illustrative Utah chatbot JIA while it remains a proposed draft; its drafting date and underlying statutory effective date remain documented separately.
- Metadata completeness warnings no longer recommend enacted or effective dates for proposed and draft instruments.
- Migrated the JIA disclosure crosswalk from the legacy category-shaped EveryAILaw obligation path to the canonical transparency `of:ObligationCategory` IRI.
- Generated Obligation-First records and the naming profile now use the canonical JSON-LD context document at `https://obligationfirst.org/v1/context.jsonld`.
- Reclassified Colorado SB 26-189 as `enacted` and its six substantive ADMT obligations as `prospective` after verifying that the duties apply to consequential decisions beginning January 1, 2027. Specified rulemaking and administrative provisions took effect on passage.
- Reclassified the Dentacor RMA and its three agreement-specific obligations as `expired` after its initial mitigation term ended May 31, 2026. The public OAIP pilot page remains live, but no separately approved public extension instrument was located as of July 25, 2026.
- Synchronized current version and registry-count claims across the roadmap, lockfile, README, About page, and hand-authored reference pages.
- Separated instrument legal `status` from PubLedge `editorial_status` across the protocol, schemas, validator, templates, records, rendered detail pages, JSON API, and Obligation First export.
- Corrected current roadmap wording, inventory totals, and session-relative labels while preserving historical milestone counts.

### Added

- A canonical fail-closed CI entrypoint covering source validation, build output, Obligation-First validation, reviewed contract fingerprints, manifest scope, and patch cleanliness.
- Raw byte-determinism and generated-tree parity checks across UTC and America/Denver, backed by a shared build clock.
- Scheduled-verification and workflow-invariant evals that prevent partial CI paths from bypassing the canonical gate.
- Temporal-status evaluation for future effective dates, elapsed RMA terms, and enacted records that pass their effective date.
- Temporal-status contract fixtures plus term-order, expiration-evidence, and supersession-link invariants.
- Expanded public-claims evaluation deriving release versions and registry totals from repository data.

## [0.1.3] - 2026-07-25

Adopter-conformance release. Brings PubLedge to Obligation-First Level 2 by publishing the naming profile the spec has required since obligation-first 0.4.0, and picks up the Colorado ADMT obligation work.

### Added

- **Obligation-First naming profile** at `/.well-known/obligation-first-naming-profile.jsonld`, with the tamper-evidence sidecar at `/.well-known/obligation-first-naming-profile-manifest.txt`. EveryAILaw and AI Incident Law have published one since obligation-first 0.4.0; PubLedge had not, despite being the adopter whose `@id` grammar diverges most from the spec's opacity guidance, so there was nothing to check that divergence against. Generated in `build-extras.js` rather than hand-placed, because `docs/` is build output. Declarations are descriptive: each `void:uriRegexPattern` is verified against all 112 published records, and `crosswalks` states what each entity type actually supplies (Obligation and Determination supply none today). Proceeding and Allegation are absent because PubLedge mints neither.
- **`npm run check:of`** asserts the obligation-first checkout in use satisfies the profile's declared range, delegating to the spec's shared `check-adopter-of-version.mjs` so the rule is not reimplemented here. The profile declares `obligation-first >=0.4.0 <0.6.0`: PubLedge publishes no `ObligationCategory` records, so it has no reason to floor at 0.5.0 and rides that additive release unchanged.
- Six Colorado ADMT obligation records extracted from SB 26-189 (C.R.S. §§6-1-1702 through 6-1-1706) and mapped to the statute: developer documentation to deployer, pre-decision consumer notice, 30-day post-adverse explanation, data correction and human review, three-year record retention, and the 60-day cure period. Registry obligations 26 → 32; mappings 14 → 15.
- Separate obligation legal-lifecycle vocabulary and schema, distinct from editorial maturity. Three never-operative SB 24-205 obligation records preserve its reasonable-care, impact-assessment, and consumer-rights duties without presenting them as current law. Registry obligations 32 → 35; mappings 15 → 16.

### Changed

- `RELEASE_NOTES-v0.1.2.md` renamed to `RELEASE_NOTES-v0.1.3.md`; version strings synced across `package.json`, `server.json`, `MANIFEST.yaml`, `PROTOCOL.md`, `README.md`, `PROJECT_CONTEXT.md`, and the generated site footer. Package `0.1.3` was published to npm and `io.github.snapsynapse/publedge` version `0.1.3` was published to the Official MCP Registry.
- Dropped the pre-release suffix from the protocol version: the spec is now `v0.1.2`, aligned with the stable MCP/npm package version. `RELEASE_NOTES-v0.1.2-pre.md` renamed to `RELEASE_NOTES-v0.1.2.md`.
- Removed SB 26-189 from `verification.allowed_unmapped_instruments`; it is the operative Colorado statute, not a relationship-only chain member. The allowlist now states its admission rule and a per-entry reason, and `eval-verification-allowlist` asserts that operative instruments stay out of it.
- Recorded the 2026-05 Colorado ingestion, the 2026-06/07 authority-response and release work, and this session in `ROADMAP.md`; corrected the registry totals attributed to the 2026-04-21 session.
- Upgraded GitHub-hosted `actions/checkout` and `actions/setup-node` from v4 to v5 for the Node 24 action runtime.

### Fixed

- `eval-generated-tree-parity` no longer fails purely with the passage of time. Build-date fields (`last_updated`, `today`, `days_until`, and the homepage `upcoming-days` countdown) are now normalised the way `eval-clean-build` and `eval-deterministic-build` already normalised their timestamps.

## [0.1.2] - 2026-07-21

Maintenance, adoption, and delivery hardening release. The protocol release tag is `v0.1.2`; the stable MCP/npm package version is `0.1.2`.

### Changed

- Codified the repo-scoped disposition in `INTENT.md`: maintain PubLedge as the thin recordkeeping convention of the PAICE legal graph and park standalone product expansion until a concrete demand trigger.
- Made generated freshness badges deterministic; relative age and state are now browser enhancements over an absolute `last_verified` date.
- Reframed the verification guide around source-to-current-manifest consistency and documented the limits of an unsigned, non-timestamped manifest.
- Added risk-based verification cadences for active instruments, authorities, obligations, and historical demonstration remaps.
- Made clean builds authoritative for the full generated tree while preserving GitHub Pages control files.
- Expanded the JSON API inventory, `agents.json`, `llms.txt`, and schema discovery surfaces.
- CI now runs the complete eval suite rather than a selected subset.
- Reduced the npm runtime package to the three shared libraries used by the MCP server.

### Added

- Ajv-backed JSON Schema 2020-12 validation for every instrument frontmatter record in CI.
- Verification-guide discovery through the reference sitemap, `llms.txt`, and `agents.json`.
- Generated-tree parity, discovery-contract, installed-package smoke, public-claims, and format-contract evals.
- Installable MCP discovery at `/.well-known/mcp.json` and a browsable schema index at `/schema/json/`.
- A five-minute HTML, API, and MCP adoption path in the README.
- A dedicated authority correction and response issue template.

### Fixed

- Quoted bracket-shaped and null-shaped YAML scalars remain strings instead of being reinterpreted after quote removal.
- Empty Atom and JSON feeds are regenerated instead of retaining stale items.
- Duplicate `authority-response` capability metadata was removed from `agents.json`.
- Internal-link evaluation now rejects directory targets without an index and caught the previously missing generated favicon.
- Public version, registry-count, integrity, and JSON-LD availability claims now match the delivered surfaces.

### Removed

- Dead hand-authored tool pages and the completed one-time URL migration script.
- Unused build helpers, duplicated MCP mapping parsing, stale legacy generated instrument aliases, and orphaned generated artifacts.

## [0.1.1] — 2026-06-10

First stable npm publish.

### Notes

- npm package version (`package.json`) now tracks **MCP server stability**, not the PROTOCOL.md spec maturity. The two version rates are decoupled. Spec still tracks at `v0.1.1-pre` per [PROTOCOL.md](PROTOCOL.md); the MCP server itself is stable, contract-tested (`eval:mcp-contract`), and ready for general use.
- This is the first published npm version. Earlier `0.1.1-pre` work was internal/unpublished.

### Added
- npm package: `publedge` on the public registry, installable as `npx -y publedge` for any MCP-aware agent client.
- `mcpName` field in `package.json` matching the Official MCP Registry submission (`io.github.snapsynapse/publedge`).
- `bin` entry registers `publedge` as a CLI; the existing `mcp-server.js` runs as the canonical executable.
- `files` whitelist restricts the npm tarball to the runtime surface (mcp-server.js, project.yml, scripts/lib, data/examples, mcp.json, licenses, README, PROTOCOL).
- Engine pin moved to `node >=20` to match the rest of the PAICE legal graph MCP servers (`every-ai-law`, `ai-incident-law`).

## [0.1.1-pre] — 2026-05-30

Security hardening and release-readiness patch.

### Added
- Obligation-First v0.1 binding export under `/api/v1/of/`, with companion JSON records for authorities, instruments, terms, obligations, and determinations.
- `npm run validate:of` bridge validation using the Obligation-First adopter kit, plus CI coverage for the generated binding.
- Parser regression eval covering quoted frontmatter keys and URL scalar list values.
- Verification allowlist for relationship-only instruments that preserve amendment/supersession chains without standalone obligation mappings.
- Evals for MCP URL boundaries, MCP parser lockstep, verification allowlist semantics, generated-output normalization, and manifest scope coverage.

### Fixed
- MCP `fetch_by_url` now rejects cross-origin, non-HTTPS, protocol-relative, encoded-slash, backslash, whitespace/control-character, query-string, and fragment URL forms instead of stripping arbitrary origins and matching only by path.
- MCP record loading now uses the shared parser/content loader instead of duplicated YAML and container parsing logic.
- YAML-lite parsing now preserves quoted keys such as `"@type"` as `@type` and keeps URL list entries such as `publication_citations` as scalar strings instead of malformed objects.
- MCP frontmatter parsing now matches the shared parser used by the build and validation scripts.
- `/definitions/` no longer emits a broken relative link to `PROTOCOL.md`.
- `MANIFEST.yaml` now matches the current `project.yml` hash.

## [0.1.0-pre] — 2026-04-22

### Added
- Protocol specification (`PROTOCOL.md`) and prior-art survey (`PRIOR-ART.md`)
- 14 demonstration instruments across 7 authorities (Utah OAIP, SEC Corp Fin, CFPB, IRS Chief Counsel, IRS TEGE, CFTC DSIO, Utah Legislature) and 7 instrument types (JIA, RMA, no-action letter, advisory opinion, private letter ruling, interpretive letter, statute)
- 26 first-class obligation records mapped to instruments via `data/examples/mapping/index.yml` (14 mapping entries covering every instrument in the registry)
- Canonical hierarchical URL architecture: `/{country}/{jurisdiction}/{authority}/{type}/{instance}/`; stable identifier scheme `{jurisdiction}-{authority}-{kind}-{YYYY-NNN}`; 301 redirect stubs from legacy `/container/{id}/` paths
- Four Utah statutes ingested as first-class instrument records (SB 149, SB 226, HB 452, HB 320)
- Status vocabulary (9 values) with `DEFINITIONS.md` and rendered `/definitions/` page
- Disclaimer & Source Policy at `/reference/disclaimer/`
- Frontmatter spec v0.2: decoupled `@type` from `obligation_kind`; shared interpretive-instrument core fields; withdrawal triplet; redaction_level; renderer-composed disclaimer
- JSON Schemas (`schema/jia.schema.json`, `schema/rma.schema.json`); JSON-LD context (`schema/context.jsonld`) binding to Semantic Arts gist IRIs
- JSON Schema draft 2020-12 at `/schema/json/record.schema.json` for the `record.json` payload shape
- MANIFEST.yaml with skill-provenance-style SHA-256 hash integrity across every canonical file
- 5 JIA/RMA templates under `_templates/`
- Unified site generator (`scripts/build.js` + `scripts/build-extras.js`); cross-reference validator (`scripts/validate.js`); structural validator (`scripts/verify.js`); hash validator (`scripts/validate-hashes.sh`); link checker; OCR helper
- JSON API under `/api/v1/` (containers, primaries, authorities, mappings, matrix, comparisons, upcoming, recently-changed, index manifest)
- Source PDFs + OCR text co-located with Utah OAIP RMA records
- `calendar.ics` (iCal enforcement calendar); `feed.xml` (RSS 2.0); `feed.json` (JSON Feed 1.1); `atom.xml` (Atom 1.0)
- Agent-discovery surfaces: `llms.txt`, `agents.json`, `robots.txt` with explicit allow for 25 AI and SEO crawlers
- `Schema.org` JSON-LD across the site: `LegalDocument` on every record; `WebSite` + `Organization` + `DataCatalog` `@graph` on the homepage; `ItemList` on `/instruments.html`, `/obligations.html`, `/authorities.html`; `Dataset` on `/matrix.html`; `DefinedTermSet` on `/definitions/`; `Article` on `/about/`; `DigitalDocument` on `/reference/disclaimer/`
- Split sitemap index with 7 per-section sitemaps (`records`, `authorities`, `statutes`, `reference`, `templates`, `bridges`, `meta`)
- MCP server (`mcp-server.js`) exposing 13 read-only tools: filtered instrument listing, URL-based fetch, entity-scoped search, coverage matrix, mappings, upcoming milestones, recently-changed records
- Reference pages: Protocol, Prior Art, Registry, Vocabulary, Disclaimer
- Jurisdiction index pages at every hierarchy level (`/us/`, `/us/utah/`, `/us/utah/oaip/`, etc.)
- Utah landing at `/us/utah/` with narrative + four-chapter statute map
- Browseable UI: per-column sort/filter, keyboard shortcuts (`/`, `?`, `j/k`), rich ARIA search, freshness badges, anchor-copy buttons, print stylesheet, jurisdiction chips, prev/next sibling nav, changelog strip, schema-completeness warnings
- `publedge-source-ingest` skill for authored ingestion
- Agent-readiness audit artifact at `audits/agent-readiness-2026-04-22.md`

### Changed
- Registry-as-Dataset positioning throughout: homepage, README, and llms.txt emphasize `DataCatalog` semantics rather than service-site patterns
- Status defaults for permission and enforcing colors moved to a WCAG 2.1 AA compliant green (`#1f7a43`, 5.8:1 on white) in `project.yml`
- Dark-mode foreground colors remapped to the link token so navy-on-dark text selectors pass 4.5:1 contrast
- Open Graph `og:image` URL concatenation corrected (prior `//imgs/og.png` double slash); `twitter:site` no longer emits `[object Object]` from the YAML empty-string parser path
- Homepage `og:title` now includes site name + tagline instead of bare "Home"
- Homepage "Obligations" section replaced with a three-card group summary (Requirements / Restrictions / Permissions) plus a four-card "Most cross-cutting" row

### Fixed
- Axe-core WCAG 2.1 AA violations: color-contrast (34 instances), link-name on compare bridge CTAs (2 instances), region landmark on site banner (33 instances), heading-order on `/reference/` (1 instance)
- Favicon 404: `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` declared on every generated and hand-authored page
- `NaNd` rendering in upcoming-milestones widget when a record has `effective: null` (YAML parser returned string `"null"`)
- Nested `<a>` inside `<a>` in homepage "Use PubLedge" card grid; cards now use `<div>` with a linked title
- `generateCompareBridge` emitted empty CTA anchors because containers use `.title` not `.name`; fixed the fallback chain

### Infrastructure
- GitHub Pages source set to `main /docs`
- CI: pa11y-ci WCAG 2.1 AA pass across every URL in the sitemap on every push and pull request; docs/ sync check; hash validation
- `.gitignore` aligned to portfolio hygiene baseline (`.env.*` glob, `__pycache__/`, `*.pyc`, `dist/`, `build/`, `.venv/`, `venv/`)

[Unreleased]: https://github.com/snapsynapse/publedge/compare/v0.2.5...HEAD
[0.2.5]: https://github.com/snapsynapse/publedge/compare/v0.2.4...v0.2.5
[0.2.4]: https://github.com/snapsynapse/publedge/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/snapsynapse/publedge/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/snapsynapse/publedge/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/snapsynapse/publedge/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/snapsynapse/publedge/compare/v0.1.3...v0.2.0
[0.1.3]: https://github.com/snapsynapse/publedge/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/snapsynapse/publedge/compare/v0.1.1-pre...v0.1.2
[0.1.1]: https://npmjs.com/package/publedge/v/0.1.1
[0.1.1-pre]: https://github.com/snapsynapse/publedge/compare/v0.1.0-pre...v0.1.1-pre
[0.1.0-pre]: https://github.com/snapsynapse/publedge/releases/tag/v0.1.0-pre
