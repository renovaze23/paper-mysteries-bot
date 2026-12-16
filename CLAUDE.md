# Notes for Claude sessions in this repository

- **Paper Mysteries** (the main project): the production rules are in `knowledge/` — `SKILL.md`, `RETENTION.md`,
  `LESSONS.md`, `SCORECARD.md`, `LESSONS-auto.md`. Read them before working on a film or the bots.
- **Blocky 3D story videos**: a second, separate pipeline installed as a skill at
  `.claude/skills/blocky-3d-story-video/` (Three.js + Remotion, Roblox-style avatars). Use it when the user asks for
  a blocky / Roblox-style story video. Its studio goes in `studio/` (git-ignored) unless the user says otherwise.
- `knowledge/FROM-BLOCKY.md` holds the craft learned from that skill (pacing numbers, camera recipes, sound density,
  the self-improving lessons loop) and which of it applies to Paper Mysteries. Paper Mysteries' own rules win
  wherever they conflict.
