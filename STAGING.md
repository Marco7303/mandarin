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
