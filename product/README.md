# Product

Feature stories for Closetmate that aren't built yet: the idea, the research behind it and a plan,
kept so they can be picked up later. Each story is one Markdown file with a status line.

**Worth** is how much a story or task improves everyday use, weighed against its effort and risk,
out of 10. Both tables are sorted by it, most worth doing first; ties go in the order to build them.
Scored on 6 Dec 2026: score again when a status or the data changes.

## Stories

| Story                                           | Worth | Status                   | Why                                                                                                                      |
| ----------------------------------------------- | ----- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| [Lean down](lean-down.md)                       | 9/10  | Future                   | Mostly quick, low-risk cuts of what the data shows is unused. Everything after builds on the smaller model               |
| [UI/UX revamp](ui-ux-revamp.md)                 | 8/10  | Future                   | The Today screen starts the daily loop that wear stats and learning depend on. Some phases (performance) matter less     |
| [Learning suggestions](learning-suggestions.md) | 3/10  | Step 1 done, rest future | Blocked: the taste model needs 50–100 feedback signals and there are 0. It rises once Today brings in wears and feedback |

## Tasks across stories

| #   | Task                                                                                | Story, phase            | Worth | Effort                       |
| --- | ----------------------------------------------------------------------------------- | ----------------------- | ----- | ---------------------------- |
| 1   | Drop the Laundry and Stored statuses and the outfit rating; one Remove action       | Lean down, 1            | 9/10  | Small                        |
| 2   | A Today screen: today's look, one-click Wear this, yesterday's pieces to tick       | UI/UX revamp, 2         | 9/10  | Medium                       |
| 3   | Add item with six fields up front, the rest under More details                      | Lean down, 2            | 8/10  | Small                        |
| 4   | Quick wins: item page, trip day legend, "Unbranded", unsaved-profile warning        | UI/UX revamp, 1         | 8/10  | Small                        |
| 5   | Closet toolbar down to five controls                                                | Lean down, 3            | 7/10  | Small                        |
| 6   | Split the Stylist page; occasion-first generator with looks shown at once           | UI/UX revamp, 4         | 7/10  | Medium                       |
| 7   | The closet's first impression: photos first, a list layout, a Needs photo view      | UI/UX revamp, 3         | 7/10  | Medium                       |
| 8   | Readability: a 12px floor, sentence-case item names, a darker `fg-subtle`           | UI/UX revamp, 5         | 6/10  | Small, needs approval        |
| 9   | Work out Weather and Tier in the stylist, then drop them and Pairs with             | Lean down, 4            | 6/10  | Large                        |
| 10  | One filter pattern (dropdowns with counts on Brands and Colour combinations)        | UI/UX revamp, 6         | 5/10  | Small                        |
| 11  | One occasion list, linked by id                                                     | Lean down, 5            | 5/10  | Large                        |
| 12  | Small trims: wands into ⋯ menus, a shorter Request item form, composition collapsed | Lean down, 7            | 4/10  | Small                        |
| 13  | My brands folded into the tier list as an Owned filter                              | Lean down, 6            | 4/10  | Small                        |
| 14  | Performance: load the large data modules only on the routes that use them           | UI/UX revamp, 7         | 4/10  | Medium                       |
| 15  | Fit the taste model to feedback                                                     | Learning suggestions, 2 | 3/10  | Medium, after 50–100 signals |
| 16  | Check photos offline with a fashion image model                                     | Learning suggestions, 3 | 2/10  | Large, after real photos     |
