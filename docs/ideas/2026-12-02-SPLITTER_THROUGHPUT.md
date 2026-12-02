# Slower splitters (75% → 90% → 100%)? Decided: no

**Decided with the user on 2026-12-02: skip it.** Kept so the reasoning isn't lost if it comes up again.

## The idea

Splitters feel too powerful, so make them run at 75% of belt speed, raised to 90% and then 100% by research.

## Why we skipped it

- The game's throughput limit is the belt (sellers and labs deliberately have no cap). A splitter at 75% caps **every line that passes through one** at 75% of a belt, and there's no way to build around it: you can't feed one belt into two splitters in parallel. So every main line that fans out loses a quarter until research. That reads as a tax, not a puzzle.
- The loss is invisible on the floor: the line just backs up at the splitter, which looks like a ratio mistake the player can't fix.
- What makes splitters feel powerful is probably their research (Clog sensing at 1,500 RP skips backed-up lines; Load balancing at 9,000 RP sends each good to the roomiest line), not their speed.

## If friction is wanted later

1. Move Load balancing later (e.g. after the Foundry).
2. A splitter sends to at most two sides until a cheap research opens the third.
