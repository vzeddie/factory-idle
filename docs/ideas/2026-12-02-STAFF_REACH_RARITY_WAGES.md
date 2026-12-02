# Staff: bigger reach rolls, rarer Rares early, and "doing it for the experience"

**Built** (work package 2): see the spec section "Reach rolls, no guaranteed Rare, unpaid juniors and raw goods".

Covers three of the 2026-12-02 ideas. All three agreed with the user on 2026-12-02, with the changes noted.

## 1. Reach that rolls with rarity

### Today

Reach is fixed by rarity (`RARITY[].reach`, `reachCells` in `src/engine.js`):

| Rarity | Reach | Tiles |
|---|---|---|
| Common, Uncommon, Rare | 1: the 4 sides | 4 |
| Epic | 2: the 8 around | 8 |
| Legendary | 3: diamond of radius 2 | 12 |

Each step of reach past the first adds 25% to the wage.

### Plan (agreed 2026-12-02; the user wants Legendaries to reach much further, "like 8×8", because late rooms are huge)

Reach becomes a ladder of shapes, centred on the staffer's tile. An even-sized square like 8×8 can't be centred on one tile, so the top rung is 9×9:

| Reach | Shape | Tiles |
|---|---|---|
| 1 | the 4 sides | 4 |
| 2 | the 8 around | 8 |
| 3 | diamond of radius 2 | 12 |
| 4 | 5×5 square | 24 |
| 5 | 7×7 square | 48 |
| 6 | 9×9 square | 80 |

For scale: the Garage is 7×9, the Hangar 16×16, the Launch site 18×20 and the hidden room 22×24, so a 9×9 Legendary covers about a fifth of a late room.

Each applicant rolls their reach when made:

| Rarity | Base | Rolls |
|---|---|---|
| Common | 1 | — |
| Uncommon | 1 | 15%: 2 |
| Rare | 1 | 35%: 2, 5%: 3 |
| Epic | 2 | 30%: 3, 10%: 4 |
| Legendary | 4 (5×5, up from the 12-tile diamond) | 35%: 5 (7×7), 15%: 6 (9×9) |

- `reachCells` loops over a radius up to 4 and gains shapes 4–6 (square of radius `reach - 3`).
- Each staffer stores `reach` (old staff get their rarity's base, so nothing changes for them, except Legendaries, who go from 12 to 24 tiles and from 1.5× to 1.75× wage weight).
- Wage follows reach as now, +25% a step: a 9×9 Legendary takes 2.25× a reach-1 one's weight. A real trade, not a free upgrade.
- Promotion re-rolls reach at the new rarity's odds (as it already re-rolls flaws).
- The card shows the reach as a tiny tile diagram, so the roll is visible before hiring. The floor already shades the reach of a selected staffer.
- Perk caps (`mods` sum "within the caps") stop stacked big reaches running away; whole-room perks for Epic and Legendary are unchanged.

## 2. Rarer Rares early

### Why you got one before $100K

- Rare odds start at 2% per applicant, 3 applicants a batch: ~6% a batch from the first hire. Over the ~5 batches before $100K, that's about a 1 in 4 chance.
- And the pity rule guarantees a Rare in every 8th recruit's batch (`PITY = 8`), which a strong player reaches in about an hour. So a Rare in the first hour is near certain, luck or not.

### Plan (agreed 2026-12-02)

- **Remove the guaranteed Rare entirely** (`PITY` and `pity()`). The user: "I don't like the pity mechanic especially since this isn't gacha." Rerolls stay.
- Rare's odds start at 0, not 2% (`odds: [0, 18, 1.2]`), so they appear from about $1M earned and climb.
- Odds already slide with money earned on a log scale from $1K to $1T, i.e. steadily through the whole game: the "linearly better as the player progresses" the user asked for. Only the start moves.
- Check the Star hire milestone (first Rare, ~day 1 in the model) and Dream team in pacing; with no guarantee, the first Rare is luck plus rerolls.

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
- **Threshold: 0.01%** (agreed). Commons today take 0.000X% in the Garage, so 0.001% would almost never show. 0.01% covers everyone in the Garage and Commons/Uncommons in the Annex; they start being paid around the Mill, which matches "wages later in the game".
- The Ledger's wage line skips them; nothing else changes. The pacing effect is negligible (these wages were ~0.003% of income).

## Work

Reach roll ~50 lines + three new shapes + card diagram; rarity odds and removing pity ~5 lines; wage threshold ~10 lines + 5 dictionary entries. Tests: reach odds and shapes, old staff keep base reach, no guaranteed Rare, wage below threshold is exactly 0.

## Tasks (work package 2, see 2026-12-02-AGENT_TASKS.md)

- [x] `reachCells`: radius up to 4, shapes 4–6 (squares of radius 2, 3, 4).
- [x] Staff carry `reach`; rolled in `makeStaff` from a per-rarity table; promotion re-rolls; old saves default to the rarity's base (Legendary base becomes 4). Use `a.reach` wherever `RARITY[a.rar].reach` is read today (mods, wageWeight, reach preview).
- [x] Staff card: a small reach diagram.
- [x] Remove `PITY` and `pity()`; Rare odds `[0, 18, 1.2]`.
- [x] Wage: share below 0.0001 (0.01%) is exactly 0; card shows a dictionary line per look (`words.js`) instead of the percentage; Ledger skips them.
- [x] Tests from the plan; `node tools/pacing.js` (Star hire, Dream team, whole band) and fix anything that drifts out.
