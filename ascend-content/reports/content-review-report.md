# Ascend Content Review Report

Generated: 2026-12-25T13:16:39.277Z

All records are reviewed from source JSON files; this report does not modify content status.

## Totals

- Topic question files: 50
- Company sheet files: 10
- Topic questions: 140
- Company questions: 30
- Total questions: 170

## Status

| Scope | DRAFT | REVIEWED | APPROVED | REJECTED |
|---|---|---|---|---|
| topic | 8 | 0 | 132 | 0 |
| company | 2 | 0 | 28 | 0 |
| combined | 10 | 0 | 160 | 0 |

## Difficulty

| Scope | EASY | MEDIUM | HARD |
|---|---|---|---|
| topic | 28 | 68 | 44 |
| company | 10 | 16 | 4 |
| combined | 38 | 84 | 48 |

## Questions by topic

| Topic | Questions | EASY | MEDIUM | HARD |
|---|---|---|---|---|
| Simplification | 30 | 6 | 13 | 11 |
| Percentage | 20 | 4 | 10 | 6 |
| Profit and Loss | 30 | 6 | 15 | 9 |
| Ratio and Proportion | 30 | 6 | 16 | 8 |
| Average | 30 | 6 | 14 | 10 |

## Questions by company

| Company | Questions | EASY | MEDIUM | HARD | Sections |
|---|---|---|---|---|---|
| TCS | 30 | 10 | 16 | 4 | Numerical Ability (12); Logical Reasoning (11); Verbal Ability (7) |

## Structural checks

- topic: `duplicate-option-text` — 1 question(s): PL-013
- company: `missing-explanation` — 1 question(s): TCS-011

## Duplicate and near-duplicate questions

### Exact duplicate titles

- "a marked price is 500 and a discount of 20 is given what is the selling price" — 2 records: PCT-008, PL-005 (topic-wise/quantitative/percentage.json, topic-wise/quantitative/profit-and-loss.json)
- "an item costs 400 and is sold for 500 what is the profit percentage" — 2 records: PCT-009, PL-003 (topic-wise/quantitative/percentage.json, topic-wise/quantitative/profit-and-loss.json)
- "an item costs 500 and is sold for 400 what is the loss percentage" — 2 records: PCT-010, PL-004 (topic-wise/quantitative/percentage.json, topic-wise/quantitative/profit-and-loss.json)
- "a price is increased by 20 and then decreased by 20 what is the net change" — 2 records: PCT-017, TCS-005 (topic-wise/quantitative/percentage.json, company-sheets/tcs.json)

### Near-duplicate pairs (word-bigram Jaccard >= 0.75, or same numbers + bag cosine >= 0.9)

- 1 [same-numbers + bag cosine]: PL-012 (Profit and Loss) ↔ PL-026 (Profit and Loss) — "Two successive discounts of 10% and 20% are equivalent to a single discount of what percent?" / "Two successive discounts of 20% and 10% are equivalent to a single discount of what percent?"
- 0.976 [same-numbers + bag cosine]: PCT-019 (Percentage) ↔ PL-018 (Profit and Loss) — "A shopkeeper marks an item 40% above cost and then gives a 20% discount. What is the profit percentage?" / "A shopkeeper marks an item 40% above cost and gives a 20% discount. What is the profit percentage?"
- 0.95 [same-numbers + bag cosine]: PCT-003 (Percentage) ↔ PCT-012 (Percentage) — "A price is decreased by 10% and then by 20%. What is the total percentage decrease?" / "A value is decreased by 20% and then by 10%. What is the total percentage decrease?"
- 0.945 [same-numbers + bag cosine]: AVG-006 (Average) ↔ AVG-019 (Average) — "What is the average of the first 5 natural numbers?" / "What is the average of the squares of the first 5 natural numbers?"
- 0.944 [same-numbers + bag cosine]: PL-001 (Profit and Loss) ↔ PL-002 (Profit and Loss) — "An item is bought for 400 and sold for 500. What is the profit?" / "An item is bought for 500 and sold for 400. What is the loss?"
- 0.938 [same-numbers + bag cosine]: PCT-009 (Percentage) ↔ PCT-010 (Percentage) — "An item costs 400 and is sold for 500. What is the profit percentage?" / "An item costs 500 and is sold for 400. What is the loss percentage?"
- 0.938 [same-numbers + bag cosine]: PCT-009 (Percentage) ↔ PL-004 (Profit and Loss) — "An item costs 400 and is sold for 500. What is the profit percentage?" / "An item costs 500 and is sold for 400. What is the loss percentage?"
- 0.938 [same-numbers + bag cosine]: PCT-010 (Percentage) ↔ PL-003 (Profit and Loss) — "An item costs 500 and is sold for 400. What is the loss percentage?" / "An item costs 400 and is sold for 500. What is the profit percentage?"
- 0.938 [same-numbers + bag cosine]: PL-003 (Profit and Loss) ↔ PL-004 (Profit and Loss) — "An item costs 400 and is sold for 500. What is the profit percentage?" / "An item costs 500 and is sold for 400. What is the loss percentage?"
- 0.9 [same-numbers + bag cosine]: PCT-011 (Percentage) ↔ PCT-012 (Percentage) — "A value is increased by 10% and then by 20%. What is the total percentage increase?" / "A value is decreased by 20% and then by 10%. What is the total percentage decrease?"
- 0.789 [word-bigram Jaccard]: PL-011 (Profit and Loss) ↔ PL-025 (Profit and Loss) — "A marked price of 1000 is discounted by 10% and then by 20%. What is the selling price?" / "A marked price of 1000 is discounted by 10% and then by 10% again. What is the selling price?"
- 0.789 [word-bigram Jaccard]: PL-018 (Profit and Loss) ↔ PL-029 (Profit and Loss) — "A shopkeeper marks an item 40% above cost and gives a 20% discount. What is the profit percentage?" / "A shopkeeper marks an item 50% above cost and gives a 20% discount. What is the profit percentage?"
- 0.778 [word-bigram Jaccard]: RP-006 (Ratio and Proportion) ↔ RP-027 (Ratio and Proportion) — "What is the mean proportional between 4 and 16?" / "What is the mean proportional between 4 and 9?"

## Manual review

Questions requiring manual review before approval: **10** of 170.

Every record is currently DRAFT, so every record requires manual review regardless of structural flags.

## Recommended safe approval workflow

1. Reviewer opens the source file and verifies the question, options, correct answer, and explanation.
2. Set `status` to `REVIEWED` in the source JSON after content review.
3. A second reviewer verifies and sets `status` to `APPROVED` (or `REJECTED`).
4. Run `node ascend-content/scripts/validate-content.mjs`.
5. Run `node ascend-content/scripts/import-topics.mjs` and `node ascend-content/scripts/import-company-sheets.mjs`.
6. Only `APPROVED` questions are imported; `DRAFT`, `REVIEWED`, and `REJECTED` records remain excluded.
7. Never bulk-change every DRAFT to APPROVED to populate the frontend.

## Machine-readable report

Full per-question flags and counts: `ascend-content/reports/content-review-report.json`.
