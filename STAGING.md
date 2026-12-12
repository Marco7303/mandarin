# Production and preview deployments

`main` is the production branch. Pushing it deploys the live Mori application.
Feature branches deploy to Vercel Preview. Promote an experiment by merging its
reviewed changes into `main`; keep preview-only sample data gated to Preview.

The Vercel build runs `node scripts/vercel-build.mjs`. In Production it runs
`pnpm db:migrate` before `pnpm build` and stops if migration fails. In Preview it
runs only `pnpm build`. Production credentials belong only to the Production
environment; previews use browser storage and must not share the live database
or auth project. Testing accounts later requires separate test services.

## Writing practice

Writing practice is part of the application. Choose Writing in Study options,
then Trace, Copy or Recall. Checking runs in the browser with Hanzi Writer and
Mori's existing licensed stroke paths. Writing results are session-only and do
not change flashcard progress. Unsupported characters can be skipped. Some
Taiwan stroke-order variants differ from the supplied references.

The original `feature/writing-practice` preview seeds a twenty-word sample only
for empty guest libraries. Existing libraries and production are never seeded.
Offline practice needs its JavaScript and selected stroke data loaded once online.

## Future experiments

Create a feature branch from current `main`, push it, and share its public branch
alias after verifying that a fresh visitor can open it without a Vercel account.
Existing browser libraries stay scoped to their preview origin. A preview must
not be promoted to production to make it publicly accessible.

To reject an experiment, leave the feature branch unmerged. Production stays on
`main`. To roll back a released change, revert its release commit(s) on `main`
and push; preserve user vocabulary and avoid destructive database rollbacks.

## Pronunciation experiment

Branch: `feature/pronunciation`, based on the verified production release
`52d4a86`. This starts from the released application; pronunciation playback is
not implemented yet. Pushes to this branch update its Vercel Preview only.

Empty guest libraries get “Mandarin · sample set” with twenty words, so testers
can use the site without accounts, database credentials or importing a file.
Existing guest libraries and signed-in libraries are never replaced. The sample
is enabled only in Vercel Preview on the approved experiment branches, never in
Production. Preview changes must be explicitly merged into `main` to go live.

See [PRONUNCIATION.md](PRONUNCIATION.md) for the initial integration and validation
plan. Discarding the branch leaves the live application unchanged; there are no
pronunciation schema changes or database migrations to undo.
