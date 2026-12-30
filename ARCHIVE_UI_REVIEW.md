# TACOM 198X UI review

2026-12-29 · Owner review supersedes earlier title fade, separate Scenarios utility and browser-managed offline distribution plans. Keep existing saves, calculations, PDFs and routing intact during layout work. Record evidence in FEATURE_PARITY.md and decisions in DESIGN_DECISIONS.md.

## Delivery order

1. **Shell and shared controls** · In progress, [PR 129](https://github.com/Senesar/Firelock-Companion/pull/129). One permanent row with inline identity, Scenarios beside Armies and Settings separate. Remove repeated Home branding. Next standardize checklist selectors, contextual help, dialogs and compact controls.
2. **Army Builder** · In progress. See [PR 130](https://github.com/Senesar/Firelock-Companion/pull/130) for searchable faction and ability checklists and independent force summaries. Align independently scrolling panels. Remove duplicate Sheets access. Default preview and contextual rule help in [PR 131](https://github.com/Senesar/Firelock-Companion/pull/131). Verify on touch devices that each force collapses independently and retains points, factions and counts. Force headings, costs and notes now have separate lines. Anchored toolbar, per-force costs and integrated source and type pickers in [PR 132](https://github.com/Senesar/Firelock-Companion/pull/132). [PR 134](https://github.com/Senesar/Firelock-Companion/pull/134) separates capacity, shortfalls and warnings. Check on a physical phone. Review delayed hover and tap explanations on devices.
3. **Art** · Packaged booklet variants now take priority in records and lists. Dedicated artwork for other units remains outstanding. Inventory missing assets, rights and credits. Use official or Rifle Infantry art where available, with responsive crops and low glare. Keep grid detail and smooth shading. Review Army on devices before Print.
4. **Home and Scenarios** · [PR 133](https://github.com/Senesar/Firelock-Companion/pull/133) prioritizes resume, force choice, briefing, map and launch actions. Review each screen with the owner.
5. **Print** · Center sheet preview, group preparation at left and contents at right. Keep page controls, validation and PDF download available. Separate game launch. Preserve packing and generation.
6. **Play** · Group setup, resume and session controls. Anchor turn, phase and player actions. Keep private information out of shared views. Review active play separately.
7. **Reference** · Share rule explanations, readable profiles and italic booklet citations. Keep tooltips dismissible without leaving the task.
8. **Maps** · Prioritize canvas, toolbar and inspector. Eliminate stacked rounded panels. Constrain numeric field heights and prevent vertical Show reference wrapping. Group import, calibration and export.
9. **Settings** · Replace browser caching and update UI with a verified GitHub offline release link when available. Keep backup privacy warnings, version, credits and recovery. No Pages changes.
10. **Polish** · Edit repetitive prose throughout. Check contrast, glare, text scaling, focus, touch, empty states, alignment and layout stability.

## Review criteria

Exercise 320–479 px single-pane, 480–767 compact, 768–1023 tablet, 1024–1439 desktop, 1440–2559 wide and up to 3440 × 1440. Use available width and text scale to determine readable pane counts. Core actions must remain reachable without document scrolling. Verify independent scroll boundaries with wheel and touch, including long forces and expanded controls. Browser checks do not replace visual sign-off.

## Parallel rules review

Reconcile the supplied community errata against the applicable edition. Track source, date, original rule, clarification, confidence and affected tools. Separate confirmed rulings from proposed wording and missing context, particularly Page missions and Pathfinder towing. Test confirmed gameplay changes independently. Do not infer missing thread content or publish private files.
