# PubLedge Intent

Project status: Suspended (repostatus.org), as of 2026-12-10.

## Scope

This file governs strategy for the PubLedge repository. Cross-portfolio strategy remains authoritative in the PAICE Foundation INTENT. Schema semantics remain authoritative in Obligation First.

## Current disposition

PubLedge is the thin recordkeeping convention of the PAICE legal graph. It defines how civic, legal, and regulatory publication records are structured, named, linked, and exposed to agents.

Within the shared Obligation-First graph, PubLedge owns administrative issuance events for its instruments. These records target an instrument and do not decide an allegation. AI Incident Law remains the owner of adjudicative determinations about public matters.

PubLedge does not compete with established timestamp or provenance infrastructure. SHA-256 and the current manifest provide file-to-manifest consistency. Independent publication-time evidence, when required, should be delegated to established mechanisms such as RFC 3161 or OpenTimestamps and represented as pluggable evidence.

Standalone product ambitions are parked. The repository remains public and receives routine maintenance, and its published `0.x` MCP server remains available, but new product investment requires a concrete demand signal.

## Active work

- Routine security, dependency, accessibility, build, and registry maintenance.
- Accurate maintenance of existing Utah demonstration remaps. The remaining CFPB and CFTC demonstration remaps are frozen schema fixtures, published but not reviewed for currentness.
- Obligation-First naming-profile and schema compatibility.
- Legal-graph integration work required by an active downstream consumer.
- Corrections and authority responses that improve record fidelity.

## Parked work

- Browser-side registry and comparison product development.
- Broad new-jurisdiction or full-corpus ingestion.
- Branch-and-strip into a reusable standalone protocol product.
- Dedicated promotional campaign.
- New cryptographic or timestamp infrastructure.

## Revisit triggers

Reconsider parked work only when at least one of these occurs:

- A Legal Graph licensing conversation surfaces a concrete recordkeeping requirement.
- AI Incident Law needs PubLedge publication metadata in production code.
- A regulator, court, or civic body signals interest in machine-verifiable publication records.
- A real adopter requests a reusable protocol distribution or additional jurisdiction coverage.

## Exceptions to Repo Standards

- `agents.json` is served only, at `docs/agents.json` (https://publedge.org/agents.json), with no repository-root copy. Repo Standards categorize `agents.json` as travels-with-code at the repository root. Here it is build output of `scripts/build-extras.js`, is fetched over HTTP by `server.json`, `llms.txt` and the README, and is committed under `docs/`, so a clone already carries it. A root copy would add a second file that can drift without serving a consumer the committed `docs/` copy does not.

## Decision history

- 2026-06-09: Repositioned PubLedge as a convention atop established timestamp infrastructure and parked standalone ambitions.
- 2026-07-21: Promoted that disposition into the repository's authoritative intent and aligned maintenance priorities around it.
- 2026-07-28: Clarified the administrative issuance boundary with AI Incident Law's adjudicative determinations.
- 2026-09-24: Recorded the served-only `agents.json` exception to Repo Standards.
- 2026-12-29: Retired two IRS examples and one SEC example from the catalog and v1 source scope. Keep the 15 published identifiers as notices without successors. Preserve historical evidence and support for the instrument types.
- 2026-10-11: Froze the five federal demonstration remaps, with the obligations and authorities reachable only from them, as schema fixtures (supply comparison S3, `design/SUPPLY-COMPARISON-2026-10-11.md`).
- 2026-12-18: Confirmed project status Suspended (repostatus.org), set 2026-12-10 under the portfolio's strict stable line. Evidence: latest release `v0.2.5` and npm `0.2.5` are pre-stable `0.x`; no protocol or MCP 1.0 has been declared, so Inactive does not apply; work is limited to demand-gated maintenance. Reworded the disposition so the MCP server is described as published `0.x`, not stable.
