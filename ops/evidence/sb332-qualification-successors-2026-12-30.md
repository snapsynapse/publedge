# Utah SB 332, Artificial Intelligence Revisions

Revision 1, December 30, 2026. These two notes explain warnings in the [admission receipts](../../data/admission/receipts.json) at `004361c711c9e93c66ba1a2fa06b456451cf18ee`. They apply only to Utah’s 2025 SB 332. The [instrument timeline](../../data/examples/instruments/us-ut-legislature-statute-2025-sb332.md#timeline) already reflects the later evidence.

## D-357. Effective date

Use March 25, 2025 for SB 332. [Enrolled §2](../../data/admission/sources/utah-sb332/SB0332-enrolled.txt#L40-L46) makes May 7, 2025 the fallback. Under §2(2)(a), approval by two-thirds of all members elected to each house makes the governor’s approval the trigger. The [final floor votes](../../data/admission/sources/currentness-2026-11-24/sb332-history.txt#L14-L25) show 24 of 29 senators and 74 of 75 representatives voting in favor. Both exceed the respective thresholds of 20 and 50. The governor signed on March 25. This resolves the earlier uncertainty about the vote totals and displaces the May 7 reading for this bill.

## D-358. Legislative events

The [legislative action history](../../data/admission/sources/currentness-2026-11-24/sb332-history.txt#L5-L36) supplies the events missing from the enrolled text. The [governor’s signed-bills register](../../data/admission/sources/currentness-2026-11-24/governor-api.txt#L741-L940) independently lists SB 332 under March 25, 2025.

| Date | Event | Action | Vote |
|---|---|---|---|
| 2025-02-24 | Senate introduction and first reading | SREAD1 | |
| 2025-02-26 | Senate committee recommended passage | SCAFAV | 7-0-1 |
| 2025-03-03 | Senate passed on third reading | SPASS3 | 24-0-5 |
| 2025-03-04 | House committee recommended passage | HCAFAV | 8-0-3 |
| 2025-03-05 | House passed on third reading | HPASS3 | 74-0-1 |
| 2025-03-25 | Governor signed | GSIGN | |

## Matching the retained warnings

Match the native path `data/examples/instruments/us-ut-legislature-statute-2025-sb332.md` in `pub:evidence_inputs` for the [instrument](../../docs/api/v1/of/records/us-ut-legislature-statute-2025-sb332.json) or its [issuance determination](../../docs/api/v1/of/records/us-ut-legislature-statute-2025-sb332-issuance.json). Check the review packet and the SHA-256 of each exact UTF-8 string in `pub:source_review_unresolved` without adding a newline. Array positions are zero-based receipt locators only.

| Receipt | Review packet SHA-256 |
|---|---|
| Current | `ac81ebf3becb8599f6033a46551017420766ecbab8a79a4693eb4c0840b604f5` |
| Embedded in `supersedes.receipt` | `ad3c5755c52e64c6fba5d00117de2b57dba0291757f7084cc28f0b5641a1f09d` |

| Note | Location in both receipts | Warning SHA-256 |
|---|---|---|
| D-357 | `unresolved[0]` | `abbe39ca74d6b8225e9b6a5dfc3543b11da476b44243671c0961b052931613d5` |
| D-358 | `unresolved[1]` | `c59c5c6bb36017980ec23b74ea74daacb453351a22e7083004416bf0fbf415e3` |

Preserve both receipts, the separate amendment qualification, the exported warnings and the verification dates. Recheck any mismatch or corrected action history before applying these notes. Record any change in a new dated revision. These findings cover only the listed events and commencement, without extending the review to later codification or applicability.
