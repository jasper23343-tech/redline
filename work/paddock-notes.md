Visual thesis: broadcast paddock with real motorsport photography, high contrast charcoal, italic racing numerals and class-specific accents.
Content: registration image/masthead, driver details and contract; circuit blueprint, race briefing and championship progress; dynamic tier objectives for earned rewards.
Interaction: brief screen arrival, track outline trace and seat/CTA feedback. Respect reduced motion.
Investigated current local untracked career code, CAREER.md, progress and HUD markup. No save schema migration needed.

Implemented in src/career/{career.css,index.ts,state.ts}. Art uses existing in-game track renders (career.webp/formula.webp), no new GPU scene or third-party media. Class accent follows tier, including HUD. Keyboard controls in a disclosure. Frontend keeps previous selectors. Test browser in parent session.
Optional Report.bonus field starts a per-season streak for clean kart racing, F4 teammate duels, F3 positions gained or podium, F2 top-five discipline and F1 win plus fastest lap. Credits 120/200/300/400/750 with 50 per streak up to +150, reset on failed round or new season. Cash total includes bonus. No change to promotion rules.
node --experimental-strip-types work/check-bonus.mjs passed five tiers, including DNF reset, duplicate processing and old reports.
npm run typecheck passed (tsc --noEmit via tsconfig). Browser testing coordinated by parent.
