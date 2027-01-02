# TACOM 198X design system

Approved direction · 2026-12-29 · D02–D07, D09–D11. This is the implementation specification for the [migration](ROADMAP.md). Values describe the reviewed standalone study. Record adjustments and measured results in the [decision ledger](DESIGN_DECISIONS.md). Preserve functionality across themes and both distributions.

## Information and interaction

- Use MekBay for continuity between catalogue, force and record. Use D&D Beyond for scannable rows and progressive filters, Quartermaster for touch hierarchy, PatternFly for tree selection, Spectrum for searchable choices and the NASA manual for typography, alignment and figures. See [references](DESIGN_DECISIONS.md#reference-review). Use original project assets and local code.
- Use plain task names, aligned numbers, whitespace and fine dividers. Avoid ornamental panels, fake aging, decorative badges, excessive rounding, promotional copy and dashboard clutter. Keep primary actions visible and secondary actions nearby.
- Tap a name to inspect. Add separately. Show selected and favorite states visibly and programmatically. Keep the item in the list. Show quantity, line cost, next addition and remaining or excess points. Allow editable overages. Distinguish invalid choices from capability warnings. Preserve existing exceptions.
- Use local searchable comboboxes for long lists including units, saves, sheets, stock and layers. Support partial matches, progressive loading, clear, empty results, arrow keys, Enter and Escape restoring the committed selection. Short fixed lists stay native. Group headings disclose children and counts. Retain filters, scroll, expanded groups, side and selection after inspection or rotation.
- Keep global lookup separate from private saves, force data and concealed mappings. Clear private feedback on handoff. Suppress irrelevant Antipodes content. Respect existing scenario and expansion settings.
- Provide immediate feedback at the changed control, announce results without stealing focus and offer undo for reversible changes. Keep undo available outside timed messages. Confirm destructive replacement. Label dialogs, contain focus, allow cancellation and restore focus on return.

## Visual treatment

| Role | Reviewed starting values |
| --- | --- |
| Surfaces | Charcoal #151B21, panel #1D252D, navy #24313E, text #EFF2F4 and secondary #C2CDD6. Preserve light, dark and high-contrast preferences. |
| Emphasis | Amber #EF995F on dark, ink #161D23 on amber, blue #BAD9FF for references, muted olive where appropriate. Reserve warning colours for text-backed alerts. Focus #FFE09B on dark and #101822 on light. |
| Typography | Open Sans or system sans fallback, with local licensed assets only. Start with 16 px body, 15–16 px supporting labels, 19 px equipment copy and 20 px headings. Use relative sizing, generous line spacing and tabular figures. Keep the existing saved scale choices compatible. |
| Artwork | Warm paper #E6E5DB with continuous 24 px grid. Keep the graphic itself untinted. Behind the near-black name, use soft charcoal shading from the upper left toward the lower right, 12.5–17% opacity. Fade the shading over roughly 54–92 px without fading the grid or adding a title banner. |
| Record | Show role, illustrated unit, designation, name and cost together. Spell out stat names. Separate labels and values. Use hatched [N/A] for spare cells, hidden from screen readers. Preserve real zeroes. Distinguish spotting from weapon strength. |
| Equipment | Separate bold weapon names, ammunition variants, labeled values and rule text. Keep game notation intact. Use one uniform italic citation, e.g. *The Federal States-Army, FM 100-1-8X · p.32*. Avoid duplicate source panels. |
| Print | Use shared hierarchy, source references, page numbers, aligned figures and clear handout labels on low-ink paper. Preserve physical scale, legible type, card grouping and cut alignment. |

Design for the hosted application first. Use the same profile artwork in the standalone HTML. Approved unit illustrations belong in the catalogue and record. Standee thumbnails are the fallback. Keep manuals, private studies and saves separate.

## Responsive contract

Start with available content width in rem. At a 16 px base, start single below 704 px, split from 704 px and inspector from 1136 px. Increase the thresholds with text size. Keep manual layout choices where they fit. Use the same state in every presentation.

- Single · Roster first with direct Units, Record and Force navigation. Retain the selected workspace. In short landscape views consider side-by-side art and designation. Allow scrolling past every control when the keyboard reduces height.
- Split · Catalogue and roster. Inspect a unit in the right pane with a clear return path. Never obscure catalogue controls.
- Inspector · Centre record largest. Start at 28 / 45 / 27 percent with minima 22 / 27 / 21 rem. Constrain the workspace near 140 rem on ultrawide screens, keeping body lines readable.
- Navigation · One permanent row with inline TACOM 198X, six destinations, Find and Settings. Use the compact picker when space is limited. No idle title animation.
- Workspace · Keep controls stationary, use the remaining viewport height for aligned panes and contain overflow in each list. Preserve the largest area for the inspector. Keep labels intact and touch targets at least 44 CSS pixels tall. See [review criteria](UI_REVIEW.md).

## Accessibility acceptance

Target WCAG 2.2 AA. Check normal text at 4.5 to 1 and large text and meaningful control boundaries at 3 to 1. Measure actual themes, disabled, hover, selected and focus states. Pair colour with text, shape or underlining. Preserve visible focus, reading order, meaningful names and native control semantics. Primary touch targets are at least 44 × 44 CSS px. No hover-only action. Respect reduced motion and forced colours. Verify 200% scaling, long names and user text spacing without clipping. Follow the [test matrix](TESTING.md#v11-verification-matrix).


## Approved cross-workspace revisions · 2026-12-30

- Prioritize mobile reading. Aim for 70–80% usable content height, hide secondary tools in contextual menus and preserve tap sizes, scroll position and selection across rotation. Keep essential actions reachable with the keyboard open.
- Use 4 px between paired controls, 8 px between related elements and 12–16 px between sections as starting points. Align comparable rows, zero absent categories and stack on narrow screens. Avoid duplicate totals, wrapping navigation and animated displacement.
- Prefer continuous catalogue browsing with stable rows and bounded initial rendering. Verify performance and position retention before acceptance. Keep search, removable filters and extensible official/unofficial content choices together.
- Use approved Firelock artwork, muted faction imagery in roster headers and portraits in lists. Keep force identity independent of faction colors. Use battlefield art on Home and Play, technical imagery in Print and Reference, map excerpts in Scenarios and contours in Maps. Keep Settings quiet. Use illustrations in saved armies and empty states where useful.
- Keep decorative images behind legible surfaces and out of accessibility announcements. Offer reduced artwork and reduced motion. Preserve contrast, focus, text scaling and low glare from 320 to 3440 px. Reserve the artwork area during loading.
- Continue with anchored help, optional image enlargement, related ammunition, local feedback and reversible actions. Keep destructive tools separate. Review Army and the other workspaces on devices before sign-off. Keep the Play and production approvals separate.

## RC1 acceptance

Home offers Print sheets for an empty selection and Game night check for existing sheets. Keep both cases usable at 320 CSS pixels. The draft force columns stack on narrow screens. Keep quantity controls reachable and totals legible with long names. Check the setup panel beside the sheet on wide displays and the single-pane switch on phones. Clear obsolete review text after inputs change. [Observed results](UI_REVIEW.md#rc1-workflow-review) distinguish current behavior from these criteria.

## Cross-page review


Exercise 320–479 px single-pane, 480–767 compact, 768–1023 tablet, 1024–1439 desktop, 1440–2559 wide and up to 3440 × 1440. Use available width and text scale to determine readable pane counts. Core actions must remain reachable without document scrolling. Verify independent scroll boundaries with wheel and touch, including long forces and expanded controls. Browser checks do not replace visual sign-off.
