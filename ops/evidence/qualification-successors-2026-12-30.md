# Utah legislative history updates

Revision 1, December 30, 2026. These notes explain three warnings carried forward in [the admission receipts](../../data/admission/receipts.json) at `534b468626434aa6a4d8372b8b72366ea9c92922`. Use the retained action histories and governor’s signed-bills register for the events below. The enrolled bills establish their text and effective-date provisions. Earlier receipts retain the limits of what was available to their reviewers.

## First readings and signatures

| Note | Instrument | First reading in chamber of origin | Governor signed | Earlier date to set aside for signing |
|---|---|---|---|---|
| D-089 | [SB 226](../../data/examples/instruments/us-ut-legislature-statute-2025-sb226.md#timeline) | Senate, February 4, 2025 | March 27, 2025 | March 25, 2025 |
| D-094 | [HB 452](../../data/examples/instruments/us-ut-legislature-statute-2025-hb452.md#timeline) | House, February 10, 2025 | March 25, 2025 | March 26, 2025 |

For SB 226, compare [SREAD1 and GSIGN](../../data/admission/sources/currentness-2026-11-24/sb226-history.txt#L5-L40) with the [March 27 register entry](../../data/admission/sources/currentness-2026-11-24/governor-api.txt#L561-L622). For HB 452, compare [HREAD1 and GSIGN](../../data/admission/sources/currentness-2026-11-24/hb452-history.txt#L5-L38) with the [March 25 register entry](../../data/admission/sources/currentness-2026-11-24/governor-api.txt#L741-L844). The HB 452 timeline places its effective date on May 7, 2025, after signing. Use the 2025 bill titles to distinguish numbers reused in other sessions.

## SB 226 vote and commencement

**D-098.** The [final readings](../../data/admission/sources/currentness-2026-11-24/sb226-history.txt#L18-L29) record Senate passage on February 24 by 24–0–5 and House passage on March 7 by 69–0–6. Counting all elected members gives 24 of 29 and 69 of 75. Both reach the two-thirds thresholds of 20 and 50 respectively.

Under [enrolled §9(2)(b)(i)](../../data/admission/sources/utah-sb226/SB0226-enrolled.txt#L215-L223), the March 27, 2025 signature triggered only the [§7 amendment to §63I-2-213](../../data/admission/sources/utah-sb226/SB0226-enrolled.txt#L197-L209). Keep May 7, 2025 for the remaining provisions under §9(1). Do not apply the signature date to the entire bill or transfer this exception to HB 452.

## Matching the retained warnings

Match the native record, review packet and SHA-256 of the exact UTF-8 warning string without a trailing newline. The zero-based positions below are locators only. Check the native input in `pub:evidence_inputs` when reading a warning in `pub:source_review_unresolved`. A mismatch requires a fresh comparison.

| Note | Native record and receipt location | Review packet SHA-256 | Warning SHA-256 |
|---|---|---|---|
| D-089 | `data/examples/instruments/us-ut-legislature-statute-2025-sb226.md` · `unresolved[0]` | `221ccb05b61eb7c2218951371a9aa5b8e33a4d7d28fb68888d58f36000edc29b` | `138a9d7853bb3a58ab2b484b82ad62aee952ffe6ed615e3ed6558d073a21c2b1` |
| D-094 | `data/examples/instruments/us-ut-legislature-statute-2025-hb452.md` · `unresolved[0]` | `2f03c5cd0ee8a1c65e53037431c8a5698a1d5c48afa77cb98991a1a86f7c73f9` | `82562496235c0577c6f051fc6610a98841abe37964676391af738170df3a1ec5` |
| D-098 | `data/examples/instruments/us-ut-legislature-statute-2025-sb226.md` · `unresolved[1]` | `221ccb05b61eb7c2218951371a9aa5b8e33a4d7d28fb68888d58f36000edc29b` | `b5549f324192002e8a1fcd9e6a824b01b39bd4b59a738a33b52a88bda938bb42` |

The current and embedded receipts remain intact. Only the identified event and vote questions are resolved here. All other qualifications, including current codification, applicability and review limits, retain their own evidence requirements. These notes neither renew verification dates nor change the exported records. Record a future change in a new dated note.
