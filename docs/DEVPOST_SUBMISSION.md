# Devpost submission draft

## Project
Cloud9: Sky Strikers 3D

## Pitch
A 60-second 3D hovercraft sports game built for crowded esports event booths. Play as a solo striker or challenge a friend, score bonus bank shots, and watch live standings on a second screen without a backend.

## Inspiration
Convention games should be readable from a distance, playable within seconds, and exciting enough for a crowd. Our previous tactical-briefing design was too complex for a short booth visit. Sky Strikers replaces that flow with one intuitive objective: put the orb through the opponent's goal.

## What it does
Two original hovercrafts collide with an orb in a sunlit floating stadium. Banked and golden goals give two points. The final fifteen seconds introduce a modifier selected from a documented arcade weighting of historical outnumbered-round recovery. Solo bot, two-player duel, offline crowd display, podium, initials, CSV export and MVP PNG are integrated.

## How it was built
TypeScript, Vite, Three.js, Cannon-es, Web Audio, BroadcastChannel, localStorage and a service worker. Python streams authorized GRID data and publishes only aggregate counts and arcade weights. The GRID recovery proxy comprises 45 successes in 318 outnumbered post-plant rounds out of 959 eligible rounds from 28 series. This does not estimate causal effects of specific tactics.

## JetBrains AI workflow
An authenticated Junie CLI review identified missing direct bumper-contact tests and redundant cloud/bumper/ball meshes. We added the regression test and batched procedural meshes. See docs/AI_WORKFLOW_STORY.md for the actual audit and verification. WebStorm project run configurations reproduce the packaging and testing workflow.

## Links
- Live game: https://adeelfalaksher.github.io/sky-strikers-3d/
- Source: https://github.com/adeelfalaksher/sky-strikers-3d
- Spectator: https://adeelfalaksher.github.io/sky-strikers-3d/?tv=1

This draft is not a submitted Devpost entry. Artwork and video evidence are reserved for the final submission.
