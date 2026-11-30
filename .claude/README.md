# Project conventions (.claude)

Everything a developer (or Claude Code) needs to work on Closetmate the way it's been built:
the owner's preferences, architecture, coding standards, data rules and the decisions behind them.
The root `CLAUDE.md` imports these files, so Claude Code loads them on every session. Edit them
here; keep `CLAUDE.md` as the short entry point.

| File                                                 | What's in it                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| [docs/product.md](docs/product.md)                   | What the app is, who it's for, and the owner's standing preferences   |
| [docs/workflow.md](docs/workflow.md)                 | Commands, checks, how changes are made, verified, committed, deployed |
| [docs/architecture.md](docs/architecture.md)         | Stack, folder layout, server/data flow, API, read-only copy           |
| [docs/coding-standards.md](docs/coding-standards.md) | Code conventions, UI kit, styling, forms, icons                       |
| [docs/data-model.md](docs/data-model.md)             | `db.json`, entities, referential rules, schema versions               |
| [docs/features.md](docs/features.md)                 | Behaviour of each screen: closet, outfits, log, stats, stylist, trips |
| [docs/catalog-curation.md](docs/catalog-curation.md) | How wardrobe data is added: sourcing, photos, article numbers, sizes  |
| [docs/decisions.md](docs/decisions.md)               | Decision log: what was decided, when and why                          |

When a decision changes, update the relevant doc **and** add an entry to `docs/decisions.md`.
