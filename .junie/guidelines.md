# Sky Strikers engineering invariants
- Keep all scoring in the Cannon-es fixed 60 Hz simulation; render must never influence physics.
- Protect the 8 GB kiosk budget: bounded pools, pixel ratio cap, no textures or network services.
- Every menu action must work; keyboard, pointer, controller and local duel must be tested.
- Use only original geometry and synthesized audio. No third-party game assets.
- Never commit raw GRID logs, metadata or identifiers. Publish only anonymous aggregate counts.
- Modifier weights are an arcade design transformation of observational round-recovery rates, not causal effect estimates.
- Run npm test, npm run typecheck, npm run build and pytest before release.
