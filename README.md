# GALVURE

Brand identity and creative partner for Moroccan businesses.

## Site and Lab

Run `node build.mjs` to build the public pages and the Lab under `dist/`. The editor is available at `/lab/` on deployments that publish `dist/` from this branch.

Lab source lives in `lab/galvure-lab-app/`. The branch workflow runs `node build.mjs --lab-only` and commits updated runtime files to `dist/lab/` after source changes. Edit the Lab source rather than its generated site files.
