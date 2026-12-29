# PubLedge development fixture for Obligation-First 1.0.0

This offline compatibility fixture uses the 130 records at the revision in `candidate.json` without migrating them. Only the candidate naming profile targets `>=1.0.0 <1.0.1`. Keep these files out of the served export. The published profile remains on the 0.6 line.

The 13 exclusions identify individual claims withheld from v1 acceptance. They do not remove records or change identifiers.
- Six `operator-evidence` holds preserve historical Utah types for two defenses, one filing and three forbearances.
- Seven `legacy-source` holds cover ambiguous federal fields. These comprise three IRS dates and the type and content of one IRS and one SEC obligation. Content digests cover the exact UTF-8 string.

The evidence test pins the declaration independently of its file hashes. Review the full exclusion set before changing that pin. Passing this check establishes fixture integrity only. Source adjudication and release approval remain separate.
