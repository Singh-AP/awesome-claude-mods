# Changelog

New mods, curation decisions and fixes, newest first. Entries from 2026-10-05 on are written by the [daily run](automation/README.md).

## 2026-12-15

- buddy 1.1.0: its command is now `/pet`, because Claude Code 2.1.347 ships a `/buddy` of its own (strict validation flagged the clash, and headless or cloud sessions refused the old name).
- Removed four listed mods: plannotator (its CLI phones home by default, ignoring DO_NOT_TRACK, installs another plugin by itself, and serves plans on 0.0.0.0 without auth over SSH), mobile-mcp (runs whatever `@latest` is on npm each session, with default-on telemetry that includes Claude's description of your goal), md-preview (by default posts edited Markdown to GitHub's API and loads any image URL) and pets (a timer runs all session).

## 2026-12-10 (later)

- Four more listed mods are now installable from here, each read in full and tested on Claude Code 2.1.337: reflect-mod, filetree, remctl and mission-control.
- Moved eight more pins to reviewed newer releases: prismantis (v0.52.1), flightdeck (more credential masking), readable-layout (0.3), guardrails (0.2), reread-guard (0.2), hal-session-auto-rename, cuelume and headroom-snip.
- Kept mixture-of-models at 0.9.0: newer versions send their own "continue" prompts and change subagent models even with no gateway set.
- Reviewed eight more listed mods for a pin: cache-tax, merge-gate, crit-tui, claude-council and terminal-browser stay listed without one, and plannotator, mobile-mcp and md-preview were removed (2026-12-15); the reasons are in `data/curation-log.json`. cache-tax's, merge-gate's and crit-tui's taglines now say what they do.
- The site retries a deploy once when GitHub can't yet see the artifact it just uploaded.

## 2026-12-10

- Added [second-opinion](https://github.com/juanmhidalgo/claude-plugins/tree/master/second-opinion): ask Codex, Gemini, Copilot or another Claude to review a diff, read-only. Read in full, 8/8 tests on Claude Code 2.1.337.
- Moved six pins to newer reviewed commits that fix current Claude Code: where-am-i, agent-radar and usage-meter (band order on 2.1.323+), cc-arcade (the band on 2.1.295+), snake (`/snake off` means off) and image-view (no redraw on an idle poll, non-PNG pastes). agent-radar now also tracks background shells.
- Reviewed and passed on 20 more; every reason is in `data/curation-log.json`.
- The daily index run now refreshes the curated list too (`npm run community`): stars, and a warning on the run for any listed mod whose repo is gone, moved or archived, or whose pin no longer installs.
- The site no longer redeploys an unchanged `main` after a run that committed nothing, and retries a deploy once when GitHub can't yet see the artifact it just uploaded, which is what its occasional failures were.

## 2026-12-07

- Added five mods, each read in full, tested on Claude Code 2.1.337 and pinned to the reviewed commit: [automode](https://github.com/mralexivy/AutoMode) (#6, after its README fixes), [agent-usage-guard](https://github.com/rbartoli/agent-usage-guard), [hal-session-auto-rename](https://github.com/vinta/hal-9000/tree/main/plugins/hal-session-auto-rename), [readable-layout](https://github.com/GarvitNangru/claude-code-mods/tree/main/mods/readable-layout) and [claudinho](https://github.com/arturogarrido/claudinho/tree/main/packages/plugin).
- Reviewed and passed on 16 more; every reason is in `data/curation-log.json`.
- Refreshed the star counts of every listed mod and checked each one still exists, isn't archived and still has its folder; every pinned mod still validates on 2.1.337.
- Removed ccprogress, which its author archived once Claude Desktop shipped task progress, and followed cockpit's move to its author's renamed account.
- hal-grammar-check's tagline now says it uses Haiku by default.

## 2026-11-17

- Added five mods, each read in full, tested on Claude Code 2.1.326 and pinned for install from here: [usage-pet](https://github.com/manson341349-beep/claude-desktop-mods/tree/main/plugins/usage-pet) (#5), [flightdeck](https://github.com/scasella/claude-flightdeck), [diffr](https://github.com/devdotfast/whiteboard/tree/main/diffr/packages/claude-code/plugin), [prismantis](https://github.com/NahumLitvin/prismantis/tree/main/plugin) and [headroom-snip](https://github.com/headroomlabs-ai/headroom/tree/main/plugins/headroom-snip).
- Reviewed and passed on 20 more; every reason is in `data/curation-log.json`.
- CI is green again on Claude Code 2.1.326: test fixtures carry the band's new `isCollapsed`, and command-explainer's tests account for `$.tool.call` now running the engine's own permission check.
- The link check skips star-history's chart API, which rate-limits bots (#8).

## 2026-10-13

- Added two submitted mods, both reviewed line by line, tested and pinned for install from here: [cockpit](https://github.com/drkokorev/cockpit-for-claude/tree/main/plugins/cockpit) (#2) and [mixture-of-models](https://github.com/alinaqi/mixture-of-models-claude-mod) (#3).
- Fixed the weekly link check: it failed on a flag lychee v2 removed, so it never checked a link (#1, #4).

## 2026-10-04

- Launched with 20 mods built and tested here (793 tests), 76 curated community mods (24 pinned and installable from this marketplace), and a daily index of every public mod.
- Fixed fake connection strings in tests that GitHub secret scanning flagged (not real credentials).
