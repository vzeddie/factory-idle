# Staff: bigger reach rolls, rarer Rares early, and "doing it for the experience"

Covers three of the 2026-12-02 ideas. Nothing here is built.

## 1. Reach that rolls with rarity

### Today

Reach is fixed by rarity (`RARITY[].reach`, `reachCells` in `src/engine.js`):

| Rarity | Reach | Tiles |
|---|---|---|
| Common, Uncommon, Rare | 1: the 4 sides | 4 |
| Epic | 2: the 8 around | 8 |
| Legendary | 3: diamond of radius 2 | 12 |

Each step of reach past the first adds 25% to the wage.

### Proposal

Each applicant rolls their reach when made. Chance of one step more than their rarity's base:

| Rarity | Base | Chance of +1 | Chance of +2 |
|---|---|---|---|
| Common | 1 | 0 | 0 |
| Uncommon | 1 | 15% | 0 |
| Rare | 1 | 35% | 5% |
| Epic | 2 | 30% | 0 |
| Legendary | 3 | 25% (reach 4: the 5×5 square, 24 tiles) | 0 |

- Reach 4 is new: `reachCells` gets a fourth shape (`che <= 2`).
- The staffer stores `reach` (save field on each staffer; old staff get their rarity's base, so nothing changes for them).
- Wage follows reach as now (+25% a step), so a wide Uncommon costs a bit more: a real choice, not a free upgrade.
- Promotion re-rolls reach at the new rarity's odds (as it already re-rolls flaws).
- The card shows the reach as a tiny tile diagram, so the roll is visible before hiring.

### Pushback

None really. It helps the packed-floor problem you describe without changing balance much (the pacing model counts staff in aggregate). The bigger lever for that exact problem is giving reach 1 the diagonals (8 tiles) for everyone; I'd not do that, as it flattens Epic.

## 2. Rarer Rares early

### Why you got one before $100K

- Rare odds start at 2% per applicant, 3 applicants a batch: ~6% a batch from the first hire. Over the ~5 batches before $100K, that's about a 1 in 4 chance.
- And the pity rule guarantees a Rare in every 8th recruit's batch (`PITY = 8`), which a strong player reaches in about an hour. So a Rare in the first hour is near certain, luck or not.

### Proposal

- Rare's odds: start at 0, not 2% (`odds: [0, 18, 1.2]`), so they appear from about $1M earned and climb. Uncommon starts at 18% as now.
- Pity: before $1M earned, the guarantee is "Uncommon or better"; from $1M it's "Rare or better" as now.
- Odds already slide with money earned on a log scale from $1K to $1T, i.e. steadily through the whole game. That is the "linearly better as the player progresses" you asked for; only the starting point moves.
- The Star hire milestone (first Rare, ~day 1 in the model) and Dream team need checking in pacing; I expect Star hire to stay around day 1.

## 3. Tiny wages: "doing it for the experience"

### Today

Wages are weight × 0.2% × (rooms/8)². In the Garage a Common on the floor takes about 0.002% of sales; benched, 0.001%. Shown as "Takes 0.002% of sales".

### Proposal

- If a staffer's share is below a threshold, it **is** 0 (not just shown as 0), and the card says a themed line instead of the percentage, from the dictionary so each look has its own:
  - Foundry Floor: "Working for the experience"
  - Star Foundry: "Logging flight hours"
  - Arcane Works: "Apprenticed for the lore"
  - Harvest Home: "Working for room and board"
  - Greenwood: "Volunteering"
- **Threshold**: with 0.001% only benched Commons in the Garage hit it, so it would almost never show. I'd use **0.01%**: it covers everyone in the Garage and Commons/Uncommons in the Annex, and they start being paid around the Mill, which matches "wages later in the game".
- The Ledger's wage line skips them; nothing else changes. The pacing effect is negligible (these wages were ~0.003% of income).

## Work

Reach roll ~40 lines + reach-4 shape + card diagram; rarity odds and pity ~5 lines; wage threshold ~10 lines + 5 dictionary entries. Tests: reach odds, old staff keep base reach, pity by earnings, wage below threshold is exactly 0.
