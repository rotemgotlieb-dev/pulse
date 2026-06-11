# Pulse — process-tab inputs (for the portfolio)

Three deliverables for the portfolio process tab, grounded in this repo's
git history, design-process.md, and two adversarial-review runs.

---

## 1. AI process data (~360 words)

**How we work**

Rotem directs; Claude proposes, builds, and critiques its own output.
Every substantial decision is surfaced as a *fork* — concrete options
plus a recommendation — and Rotem locks it. He holds final say: on the
case-study spine he picked option B over Claude's recommended A,
accepting saturation risk for a signature signal; on smaller calls he
delegates ("yes, your rec") or redlines hard. Mockups ship early and
iterate — the home page went v1 → v4, each round's redlines exposing
bugs the prose had hidden (a hover-arrow colliding with wrapped text; a
tour spotlight off by ten pixels). His standing rule: don't write
production code until the mockup is approved.

Three moments show the workflow maturing:

**1. Test-first rebuild.** The first Pulse was sixteen design-driven
"Phase" commits with zero tests. The June rebuild inverted that — it
opened with a Vitest / React Testing Library harness *before* feature
work, and test files grew 0 → 9 → 11 → 17 → 20 in lockstep with tagged
milestones. Discipline became the substrate, not an afterthought.

**2. Adversarial review.** Claude reviews its own work through
independent agents: three reviewers (spec, code, accessibility) generate
findings, then two refuters try to *disprove* each serious one before
it's accepted. Across two passes this confirmed sixteen real bugs with
zero false positives — while 116 of 116 tests and the type-checker were
green. The headline: a compare panel that literally contradicted the
heatmap beside it. Tests can't see that; structured skepticism can.

**3. Memory as a system.** A 1,344-line "read this every session"
knowledge file (~40k+ tokens) was re-architected into a ~510-token
always-loaded core, topical files loaded on demand, and a negative
"immune" checklist read only at review time — roughly a 60–80× cut in
session-start cost. The loop closes: every bug the reviews caught became
a one-line pre-commit check the next session never re-debugs.

The throughline: Claude supplies velocity and breadth; Rotem supplies
taste, the hard calls, and the bar.

---

## 2. Top durable learnings from building Pulse

1. **Tests passing ≠ correct.** Green tests and a clean build never
   caught a single one of the sixteen confirmed bugs across two review
   passes. Mechanical gates verify syntax and contracts; semantic and
   interaction correctness needs independent, adversarial review.

2. **A text readout of a visualization must share its exact semantics.**
   Same axis, same origin, same envelope. Pulse's compare panel used a
   one-sided time window while the canvas glowed symmetrically around a
   peak, so the list said "gone" about a zone the heatmap rendered
   blazing hot. "Present" has to mean *visibly present on the canvas*.

3. **One source of truth per convention.** When a field's meaning is a
   convention (axis direction, origin, units), export a single mapping
   function and route every consumer through it. Three helpers each
   re-derived the time axis locally and three got it inverted — and the
   tests passed because the fixtures mirrored the same wrong assumption.
   Assert against the authoritative consumer, not look-alike fixtures.

4. **State machines leak at the edges, not the center.** Cancelling a
   mode must also end the in-flight gesture (Esc left a drag alive and
   it zombie-respawned the mode); an aborted gesture must not commit;
   focus must be moved deliberately when the focused control unmounts.
   The happy path is easy; the teardown is where correctness lives.

5. **Never route a feature's only output through a container that can
   hide.** The compare panel — the whole point of compare mode — sat in
   a column that `display:none`s below 1400px, so the feature silently
   vanished at 1280px or 200% zoom while every button to enter it stayed
   live. A readout that can disappear is a broken feature.

6. **Honest interactivity, all the way down.** Nothing looks interactive
   unless it is; no "coming soon"; an affordance that implies a
   relationship (the back-to-portfolio chip) appears only when the
   relationship actually exists. Fake cues erode trust faster than
   missing features do.

7. **Preserve working homegrown systems; libraries are for net-new.**
   Migrating a functioning in-house Toast/Drawer/theme system to a
   "battle-tested" library trades real migration risk for marginal
   polish. Reach for libraries on new surface area, not retrofits.

8. **Treat AI memory as an engineered system.** A small always-loaded
   core + on-demand topical rules + a review-time "immune" checklist
   beats one giant always-read file — cheaper, and it actually gets
   followed. Distill every caught failure forward into one negative
   check so each hard-won lesson is paid once.

---

## 3. `?from=portfolio` back-chip — SHIPPED

The portfolio link should append `?from=portfolio`; Pulse now shows a
quiet "← Back to portfolio" chip above the tagline when that param is
present, absent on organic visits. It links to `https://rotemgotlieb.com`
(one-line override in `components/home/BackToPortfolioChip.tsx` if the
case study lives at a deeper path).

- Live: open the Vercel URL with `?from=portfolio` appended.
- Component: `components/home/BackToPortfolioChip.tsx`
  (`isFromPortfolio` predicate is unit-tested).
- Wired in `app/page.tsx`; reduced-motion gated, accent-stroke focus ring.
