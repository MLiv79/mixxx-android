# AGENTS.md — Mixxx Project Instructions

See [README.md](README.md) for a project overview, and
[CONTRIBUTING.md](CONTRIBUTING.md) for build instructions, code style,
pre-commit setup, Git workflow, and pull request guidelines.

## AI Agent Policy

- Once commit and push are approved, update `MODIFICHE_DA_RC2.md` in the same commit. Briefly add or revise only the affected entries. Delete entries for reverted changes. Skip history scans.
- After each task that changes project files, ask the user whether to commit and push the changes to `origin/manu-development` (`MLiv79/mixxx-android`). If the user already requested the push, proceed without asking again. Verify the remote commit after pushing.
- The user starts builds manually through GitHub Actions. Only trigger a build if explicitly requested.
- For `JaviLabarumDJ/mixxx-android` (currently `upstream`), commits, pushes, tags, GitHub releases and web deployments for `javilabarumdj` require an explicit user request.
- **Upstream `mixxxdj/mixxx` (`upstream`):** AI agents **must not** open, update, or reply to pull requests or issues autonomously on the official upstream Mixxx repository.

## Key Architecture

- **ControlObject/ControlProxy**: `[Group], key_name` inter-component communication.
- **Engine thread**: Real-time audio — no allocations, no locks, may emit Qt signals but cannot receive them.
- **parented_ptr/make_parented**: Qt object-tree ownership. Object must get a parent before `parented_ptr` destructs.

## Project Layout

```text
src/          C++ source (engine/, controllers/, library/, mixer/, effects/, qml/, preferences/, util/, test/)
res/          Resources (controllers/ JS/XML, skins/, qml/)
cmake/        CMake modules
tools/        Python helper scripts
```
