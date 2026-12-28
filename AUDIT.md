# TACOM 198X — rules and reliability audit

Baseline 14f7c86, rules 0.9.8, 2026-12-28. Maintain one row per finding. Severity reflects the consequence of a wrong play or corrupted save. Sources use PDF page numbers. Never package the books.

| ID | Severity | Evidence and finding | Resolution and verification |
| --- | --- | --- | --- |
| A01 | High | FM 1-8X-1 Group Demo Packet, 28-page copy, p. 22. The Reunión scenario standee lacked its independent command profile. The 20-page copy lacks the card. | Added the 25-point C3 profile to the existing ID, including modified missile and megaphone targets. Removed the source-audit and packaged-test exemptions. |
| A02 | Medium | Same packet pp. 3 and 22. Bauza lists Don while the later card identifies Xinete’s gunship as Reunión. | Open. Keep the printed list and both profiles separate pending clarification. No substitution in saves. |
| A03 | Medium | FM 100-1-AP pp. 11, 70, 74. Combined higher Mandate and Witness interpretation remains provisional. | Open. Preserve advisory wording. |
| A04 | Medium | FM 100-2-AP, Sandpiper. Airborne desant permission does not establish a numeric capacity in the present evidence. | Open. Keep capacity unknown. |

## Reproduction

Run `python audit_profiles.py /path/to/manuals` with PyMuPDF, the seven faction books, FM 3-AP and both scenario books. Use only one edition of each. The initial run checked 314 profiles. The updated run checked 315 with zero unexpected mismatches plus five derived purchase prices. Four previously documented paraphrases still require judgment. Page-level matches cannot establish every qualifier, omission or column association. Keep expansion edition labels. See [data notes](GAME_DATA.md).

Run `python verify.py --release` for packaged and browser checks. A passing test is separate from a rulebook decision. See [delivery ledger](DESIGN_DECISIONS.md) and [testing](TESTING.md).
