---
"@type": "https://w3id.org/semanticarts/ns/ontology/gist/Contract"
id: us-ut-oaip-rma-2025-002
instance: 2025-002
slug: utah-doctronic-rx-renewal-2025
name: "Doctronic Regulatory Mitigation Agreement — AI Prescription Renewal"
title: "Utah OAIP × Doctronic — AI Prescription Renewal RMA (2025)"
type: rma
source: demonstration-remap
jurisdiction: us-ut
authority: utah-oaip
issued_by:
  "@type": "https://w3id.org/semanticarts/ns/ontology/gist/SubCountryGovernment"
  name: "Utah Office of Artificial Intelligence Policy (OAIP)"
  ref: "https://commerce.utah.gov/ai/"
issuance_event: gist:Determination
enacted: 2025-10-24
effective: 2025-10-24
term_start: 2025-10-24
term_end: 2026-10-24
official_url: https://commerce.utah.gov/ai/regulatory-relief-4/authorized-pilots/doctronic/
publication_citations:
  - "https://commerce.utah.gov/wp-content/uploads/2026/01/Doctronic-Final-Agreement.pdf"
source_documents:
  - Doctronic-Final-Agreement.pdf
extracted_text: Doctronic-Final-Agreement.txt
obligation_kind: [permission, requirement, restriction]
reliance_scope: requesting-party-only
participating_party: "Doctronic, LLC"
issuing_authority: "Utah Office of Artificial Intelligence Policy"
parties:
  - name: "Utah Office of Artificial Intelligence Policy"
    role: issuing_authority
  - name: "Utah Division of Professional Licensing"
    role: co_signatory_authority
  - name: "Doctronic, LLC"
    role: participant
program: "Utah Artificial Intelligence Learning Laboratory"
statute_anchors:
  - cite: "Utah Code §13-72-201"
    url: "https://le.utah.gov/xcode/Title13/Chapter72/13-72-S201.html"
  - cite: "Utah Code §13-72-301"
    url: "https://le.utah.gov/xcode/Title13/Chapter72/13-72-S301.html"
  - cite: "Utah Code §13-72-302"
    url: "https://le.utah.gov/xcode/Title13/Chapter72/13-72-S302.html"
  - cite: "Utah Code §13-77-103"
    url: "https://le.utah.gov/xcode/Title13/Chapter77/13-77-S103.html"
  - cite: "Utah Code §58-17b (Pharmacy Practice Act)"
    url: "https://le.utah.gov/xcode/Title58/Chapter17B/58-17b.html"
  - cite: "Utah Code §58-1-501 (Unlawful/unprofessional conduct)"
    url: "https://le.utah.gov/xcode/Title58/Chapter1/58-1-S501.html"
  - cite: "Utah Code §26B-4-704 (Telehealth)"
    url: "https://le.utah.gov/xcode/Title26B/Chapter4/26B-4-S704.html"
  - cite: "Utah Code §63A-19-102 (Data security)"
    url: "https://le.utah.gov/xcode/Title63A/Chapter19/63A-19-S102.html"
  - cite: "UAC R156-1-501 / R156-1-602"
rules_mitigated:
  - "Utah Code §58-1-501(1) and UAC R156-1-501(2)(b) — unlawful/unprofessional conduct for AI-authored Rx renewal"
  - "Utah Code §26B-4-704(6) and UAC R156-1-602 — telehealth provider requirements"
  - "Unprofessional-conduct provisions across prescriber chapters, as listed in Schedule A §15.D.2: §§58-31b-502, 58-60-110, 58-61-502, 59-67-502 [sic], 58-68-502, 59-70a-503 [sic], and 58-71-502 (the signed text cites 59-67-502 and 59-70a-503 as written)"
mitigations:
  - "Three-phase comprehensive case-review process (pre-pharmacy review → retrospective review → ongoing sampling)"
  - "Identity and prescription verification protocols before AI engages with renewal request"
  - "AI may not issue new prescriptions, change doses, handle controlled substances, or modify treatment plans"
  - "Formulary limit: Schedule C of the Agreement"
  - "GenAI disclosure (§13-77-103) when a user indicates a renewal request and before the AI engages further on it; user acknowledgment before access to any function"
  - "Data-security posture per §63A-19-102 applied as if Participant were a governmental entity"
  - "Monthly reporting to ai@utah.gov including acceptance/denial counts, physician-review agreement rates, and user-complaint information; separate duty to report user complaints and adverse health outcomes of which Participant becomes aware (no deadline stated)"
status: superseded
editorial_status: published
supersedes: null
superseded_by: us-ut-oaip-rma-2026-002
withdrawn_date: null
withdrawal_reason: null
withdrawn_by_instrument: null
hash_chain_prev: null
disclaimer: ""
last_verified: 2026-09-23
schema: https://publedge.org/schema/instrument.schema.json
created: 2026-04-19
modified: 2026-12-30
---

## Summary

This record covers the initial term only. The [signed extension](https://commerce.utah.gov/wp-content/uploads/2026/12/RMA-Doctronic-Extension-10.23.26.pdf) governs the second term. See PubLedge record `us-ut-oaip-rma-2026-002` for the revised conditions.

A Regulatory Mitigation Agreement between the Utah Office of Artificial Intelligence Policy (OAIP), the Utah Division of Professional Licensing (DOPL), and Doctronic, LLC, enrolling Doctronic's AI prescription-renewal system in the Utah AI Learning Laboratory for a 12-month demonstration period. The Agreement permits AI-authored renewals of previously prescribed, non-controlled medications on the formulary, subject to its phased human-review controls. The Division's enforcement forbearance applies only while Doctronic and its affiliated prescribers comply with the Agreement's safeguards, disclosures, reporting obligations, and incorporated Proposal.

## Background

Utah faces primary-care shortages in rural counties and administrative load from routine prescription refills. Doctronic applied to the AI Learning Lab to automate 30/60/90-day renewals for previously prescribed, non-controlled medications, with a licensed-prescriber audit loop. The Agreement was executed 2025-10-23 (OAIP Director Zachary Boyd; Doctronic CEO Matt Pavelle) and 2025-10-24 (DOPL Director Mark Steinagel). Effective date is the latter signature date. Utah Code §13-72-302 authorizes OAIP to grant limited regulatory mitigation for participants in the Learning Laboratory.

## Question presented

May a participant's artificial-intelligence technology authorize the renewal of a previously prescribed medication, issue the renewal to a licensed Utah pharmacist under §58-17b, and act as the named prescriber of record — without subjecting Doctronic or its affiliated prescribers to enforcement for unlawful conduct (§58-1-501), telehealth-provider non-compliance (§26B-4-704), or unprofessional conduct across the prescriber chapters — during the demonstration period, in exchange for specified safeguards and monthly reporting?

## Regulatory mitigation granted (Schedule A, §15)

| Scope | Provision |
|---|---|
| Renewal authorization | AI may authorize renewals of verified prescriptions to a pharmacist licensed under §58-17b |
| Unlawful-conduct forbearance | DOPL will forgo enforcement under §58-1-501(1) and UAC R156-1-501(2)(b) for the conduct described in the Proposal |
| Telehealth forbearance | DOPL will forgo enforcement under §26B-4-704(6) and UAC R156-1-602, contingent on compliance with §16(A) obligations |
| Affiliated-prescriber forbearance | For providers who act solely as named prescriber in reliance on the AI and do not interact with patients directly, DOPL will forgo enforcement of §58-1-501(1)-(2), R156-1-501(2)(b), and chapter-specific unprofessional-conduct provisions |
| Out-of-scope | Mitigation does not extend to any Doctronic service outside prescription renewals as described in Schedule B |

## Obligations summary (Section 6 and Schedule A §16)

- Proposal-conforming methodology and safety protocols. Section 5.A permits the Office Director, in consultation with the Division, to amend the incorporated Proposal (Schedule B) with approval in writing. Section 12 separately requires a written instrument executed by "both Parties" to modify the Agreement; that is the signed text's wording despite its three signatories. Neither mechanism establishes that a particular amendment was approved.
- AI considered in compliance with §26B-4-704(2)(b)/(c), and not in violation of §26B-4-704(4), when Patient Journey and Clinical Workflow (Schedule B, Part 2B) is followed; with §26B-4-704(2)(e) when Escalation Protocols (Part 3B) are followed; §26B-4-704(5) does not apply.
- §13-77-103 GenAI disclosure when a user indicates a renewal request and before the AI engages further on it; users must acknowledge before accessing any function (§6.G).
- Data-security posture per §63A-19-102 treated as if Participant were a governmental entity; no sale or advertising use of user data even if deidentified.
- Monthly reports to ai@utah.gov: acceptance/denial counts, AI-vs-physician agreement rates, trends, and user-complaint information (§6.H.1).
- Separate reporting of user complaints and adverse health outcomes from AI renewals of which Participant becomes aware, with no stated deadline (§6.H.2(b)); the Agreement sets no incident-notification clock.
- 30-day post-term written report on deployment, incidents, legal actions, complaints.

## Operational observation (not an issued term)

OAIP's Authorized AI Pilots page, retrieved December 30, 2026 (Mountain time), lists Doctronic as Active for a second term from October 25, 2026 to October 25, 2027. All three parties signed the extension on October 23, 2026. The pilot remains in Phase 1. A licensed practitioner must authorize every request. OAIP reports that it has not approved Phase 2 for any medication group.

The following dated observations describe earlier evidence. The signed extension resolves the November uncertainty about continuation. The change from Doctronic, LLC to Doctronic Inc. remains unexplained.

OAIP's Authorized AI Pilots page, retrieved 2026-11-01 (UTC), still labels Doctronic Active and displays the initial term October 24, 2025 to October 24, 2026. The selected Doctronic card is byte-identical to the October 26 capture. It does not provide an attributable Office extension grant or denial, a new term interval, or a termination decision; no qualifying decision link was identified in the selected card or explicitly Doctronic-labelled decision anchors. This observation leaves present legal status unresolved. It does not establish expiry, renewal, termination, approval to continue operating, or absence of an Office decision elsewhere. The recorded initial term and September 23 verification date remain unchanged.

OAIP's Authorized AI Pilots page, retrieved 2026-10-15 (UTC), still lists Doctronic as Active with the initial term October 24, 2025 – October 24, 2026. It reports Phase 1, requiring licensed-practitioner authorization of every request, and says Phase 2 requires approval by medication group and has not been approved. This is a dated agency status observation, not independently established operation, compliance, an amended term, or permission to continue past October 24. No amendment document, written Proposal approval, Phase 2 approval, or extension decision was located among the links on the register, Doctronic pilot page, and FAQ reviewed in this source check; their absence from those pages does not establish that no such document exists.

The agreement PDF linked by the reviewed pilot page was retrieved 2026-10-15 (UTC) and is byte-identical to the signed source retained September 9. It still describes the first 250 patients as Phase One and includes Butalbital and Flecainide in Schedule C. The current register and FAQ continue to describe a per-medication-group threshold and removal of those medications. The source conflict remains unresolved: the approval mechanism, document, date, signatories or approving official, and exact changed text are unverified. The FAQ now describes a general program allowance of up to two extensions, while Section 13 of this agreement permits a single extension request; the FAQ is not an amendment or a decision extending this agreement. Renewal beyond the recorded initial term, termination, and compliance remain unverified. This source check does not renew the September 23 legal verification date.

OAIP's May 19, 2026 outcomes report describes January-April activity while the pilot was still in Phase One. It says the AI recommended renewal in 72% of cases, and each recommendation then went to human physician review. Within that 72% subset, the first reviewing physician agreed renewal was appropriate in 91% of cases. When the first physician requested more information, a second physician also reviewed the case; OAIP reports that either the first or second physician found renewal appropriate in 97% of that recommendation subset based on the information the AI gathered. In the remaining 28% of all cases, the AI escalated without recommending renewal; physicians agreed the escalation was appropriate in 69% of that escalation subset.

The report says the sample was limited, based on reports from Doctronic physicians, and subject to a separate OAIP review. It is an operational observation, not an amendment or issued term. It does not establish a later phase, compliance, extension, termination, or the pilot's current phase or status after the reporting period.

OAIP's AI FAQ, observed September 9, 2026, says the Phase 2 transition criteria were updated from 250 prescriptions total to 250 medications in each medication group, still subject to OAIP approval, and that Butalbital and Flecainide were removed from the formulary. The retained signed agreement instead describes the first 250 patients as Phase One and includes both medications in its formulary. OAIP's current Doctronic page links the signed agreement, outcomes report, medical-board correspondence, and a policy memorandum, but no signed amendment. The FAQ is therefore retained as an official dated observation and explicit source conflict; it does not establish the amendment mechanism or effective date, OAIP approval to enter Phase Two, or the pilot's current phase.

OAIP's Authorized AI Pilots page, retrieved 2026-09-24 (UTC), lists Doctronic as Active with term October 24, 2025 – October 24, 2026. It states that the pilot is still in Phase 1, that moving to Phase 2 requires OAIP approval by medication group, and that Phase 2 has not been approved. The same page refers to "the 2026 amendment" as tightening that threshold and removing two medications, but neither it nor the Doctronic pilot page links an amendment document. The amendment's date, signatories, and exact text remain unverified; the retained signed agreement is the only executed text reviewed.

## Reliance scope

Requesting-party-only. The Agreement grants mitigation to Doctronic, LLC and affiliated prescribers who act solely as named prescriber for AI-authored renewals without direct patient interaction. It is not prior art on which unrelated parties may rely; the Agreement expressly disclaims endorsement (Section 3D) and requires Participant registration (§6C). Harmed users and the State (other than DOPL) retain all legal remedies (§4D, §6B.3).

## PubLedge schema mapping

| Source element | PubLedge field |
|---|---|
| "Agreement between OAIP, Doctronic LLC, and DOPL" | `title`, `name` |
| Section 1 parties | `parties[]`, `participating_party`, `issuing_authority` |
| Section 2 (12 months beginning on execution; no end date stated) and OAIP register term October 24, 2025 – October 24, 2026 | `term_start`, `term_end` |
| Section 3 (Utah Code §13-72-201/301/302 authority) | `program`, `statute_anchors[]` |
| Section 4 (Scope of Mitigation) + Schedule A §15 | `rules_mitigated[]`, `obligation_kind: permission` |
| Section 6 (Participant Obligations) | `mitigations[]`, `obligation_kind: requirement/restriction` |
| Latter signature date 2025-10-24 | `enacted`, `effective` |
| Utah AI Learning Laboratory | `program` |

## Limitations

- Does not waive federal laws (including controlled-substances statutes), HIPAA, or disclosure/privacy laws beyond what the four corners of the Agreement expressly address.
- Does not endorse Participant's technology (§3D); advertising references to the Agreement require prior written approval.
- Terminable at will by either party (§10A) under §13-72-302(7).
- Assignment requires prior written OAIP consent (§11).
- Section 13 allows a single extension request of up to 12 months no later than 30 days before the initial 12-month period ends. The Office has published the executed extension. The original `term_end` records the first term only.
- OAIP's register lists third-party adversarial testing among Doctronic's commitments, and OAIP's FAQ says participants are expected to maintain malpractice insurance covering AI liabilities. The original text does not specify those terms. Extension §20.B.1 separately requires continuous professional liability coverage.

## Sources

- [Signed extension, October 23, 2026](https://commerce.utah.gov/wp-content/uploads/2026/12/RMA-Doctronic-Extension-10.23.26.pdf)
- [Pilot page — Utah OAIP](https://commerce.utah.gov/ai/regulatory-relief-4/authorized-pilots/doctronic/)
- [Authorized AI Pilots — Utah OAIP](https://commerce.utah.gov/ai/regulatory-relief/authorized-pilots/)
- [Signed PDF](https://commerce.utah.gov/wp-content/uploads/2026/01/Doctronic-Final-Agreement.pdf) (body title reads "DRAFT AGREEMENT"; signatures dated October 23-24, 2025)
- [OAIP outcomes report — May 19, 2026](https://commerce.utah.gov/wp-content/uploads/2026/05/Doctronic-Outcomes-May-2026.pdf)
- [OAIP AI FAQ — Phase 2 criteria and formulary changes observed September 9, 2026](https://commerce.utah.gov/ai/ai-faq/)
- [Utah Office of Artificial Intelligence Policy](https://commerce.utah.gov/ai/)
- [Utah Code Title 13, Chapter 72](https://le.utah.gov/xcode/Title13/Chapter72/13-72.html)

## Notes on this demonstration remap

Third RMA (`us-ut-oaip-rma-2025-002`) by effective date. Exercises: (1) three-party contract (regulator + licensing division + participant), (2) multi-statute mitigation bundle including unprofessional-conduct provisions across seven prescriber chapters, (3) permission + requirement + restriction obligation mix in a single instrument, and (4) concurrent term with Utah's ongoing §13-72 → §13-72a statutory transition.
