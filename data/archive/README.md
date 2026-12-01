# Archive

Copies of `db.json` written just before each schema migration (`db.backup-v{n}.json` is the file
as it was at schema version n). They're kept for history only: the app never reads them, and they
can't be loaded as they are without migrating. See `.claude/docs/data-model.md` for what changed in
each version.
