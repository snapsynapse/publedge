# Colorado SB 26-189 and Utah HB 320 legislative dates

Revision 1, December 30, 2026. These notes explain three warnings in the [admission receipts](../../data/admission/receipts.json) at `004361c711c9e93c66ba1a2fa06b456451cf18ee`. The instrument timelines already reflect the later evidence. Preserve the original observations, including the failed retrievals.

## Colorado SB 26-189

The [May 1, 2026 Senate Journal, page 1040](../../data/admission/sources/currentness-2026-11-24/co-journal-now.txt#L68115-L68185) lists SB26-189 under “INTRODUCTION OF BILLS -- FIRST READING” and identifies the bill by its subject, automated decision-making technology in consequential decisions. The [Colorado timeline](../../data/examples/instruments/us-co-legislature-statute-2026-sb26-189.md#timeline) records May 1, 2026 as introduction.

- **D-168.** The earlier review left a first-quarter placeholder in place. Use May 1 for introduction. The journal supplies the missing evidence for the date previously reported only as a lead.
- **D-167.** The next review changed that placeholder to Unconfirmed. That was the limit of the evidence at that stage. The subsequent journal comparison resolves the same event. Count one introduction across both warnings.

Keep the May 14 signature separate. Neither warning determines commencement under section 5, predecessor operation, enforcement or the effective date of implementing rules.

## Utah HB 320

**D-324.** For the 2026 Office of Artificial Intelligence Policy Amendments, use January 22, 2026 for introduction in the House and March 18, 2026 for the governor’s signature. The [House first reading and governor action](../../data/admission/sources/currentness-2026-11-24/hb320-history.txt#L7-L43) record HREAD1 and GSIGN. The [signed-bills register](../../data/admission/sources/currentness-2026-11-24/governor-api.txt#L352-L366) confirms the signature under the full bill title. The [Utah timeline](../../data/examples/instruments/us-ut-legislature-statute-2026-hb320.md#timeline) replaces the month-only introduction and earlier March 19 entry. Keep May 6, 2026 as the separate effective date.

## Matching the retained warnings

For each exported record, match the native path and current review packet in `pub:evidence_inputs` before interpreting `pub:source_review_unresolved`. Match the SHA-256 of the exact UTF-8 warning without a trailing newline. Positions below locate entries in the native receipt’s zero-based `unresolved` array. Repeated copies in derived records describe the same legislative events.

- Colorado SB 26-189 uses `data/examples/instruments/us-co-legislature-statute-2026-sb26-189.md`.
- Utah HB 320 uses `data/examples/instruments/us-ut-legislature-statute-2026-hb320.md`.

| Note | Location | Warning SHA-256 |
|---|---|---|
| D-167 | `unresolved[7]` | `d94292e99132954046f006a252bf60bfa5fbc4636332ac4c1d8361169452210b` |
| D-168 | `unresolved[0]` | `f3ef7151256e12db25da64a6b1693cbe212f9380ec09a82d976793b4e18820a7` |
| D-324 | `unresolved[0]` | `d5910196ddfe74dc1368d35e79d4bcaf24b9a84b76b7389a0498dc2e9fb6e498` |

Depth zero identifies the current receipt. Each step back follows `supersedes.receipt`. The oldest Colorado packet predates D-167.

| Instrument | Depth | Warnings | Review packet SHA-256 |
|---|---:|---|---|
| SB 26-189 | 0 | D-167, D-168 | `af4c09ad6924e91e44b9c9f97b28d6449e3804bc23e7e4556ea3d90fb7e33ca8` |
| SB 26-189 | 1 | D-167, D-168 | `ce0ff530d35f5bfebd596a9848e474246e0f5d167c48f4b0db074cabb22183fb` |
| SB 26-189 | 2 | D-167, D-168 | `b743867a9e8799c5ff145094a7c32c9a671ef06d626d7507f4a850116f606710` |
| SB 26-189 | 3 | D-168 | `721832360e4bdfc473199530aee72b6039ac2eb617344516d2df9848d46457ac` |
| HB 320 | 0 | D-324 | `8b3991fd864a3a9843986d0b7571658dc74dd1ac231a7a6285b9d5a839e65dfd` |
| HB 320 | 1 | D-324 | `b140f99a901d8f1e6f4bf389765fa85c72c5b7972a9ddf3f63132f56646e5da3` |

Recheck any mismatch against the dated sources before using these notes. Preserve the receipts, other qualifications, exported records and human verification dates. Record any correction in a new dated revision.
