# Panic Passport

*Bon Voyage!*

Seven people are travelling for work. You have 90 seconds to get them through the day.

**[Play Panic Passport](https://massolinii.it/projects/tripsafety/)**

[![The team roster, travel map and an incoming request in Panic Passport](public/preview.png)](https://massolinii.it/projects/tripsafety/)

I worked on the frontend of a private travel safety platform. I wanted to show what it feels like to use it without sharing client data or screenshots. So I turned a shift into a game. The people and places are fictional. I added the lava.

## How to play

Check in with the team to start the clock. When a request appears, select it, check the map and decide what to do. A traveller heading to Port Lumen needs to know how to swim. Even a trained swimmer may have to wait if there's a hazard at the destination.

You start with three hearts. A wrong answer or a missed deadline costs one. Lose all three and the shift ends with an F. Otherwise, your grade depends on the calls you resolve, completed trips, skills learned and hearts left.

## How it works

The game runs entirely in the browser with Vue 3, TypeScript, Pinia and Tailwind CSS.

- [Simulation](src/game/day.ts) — `advance` moves the clock forward and `act` handles a decision. Both accept a random number generator so tests can replay a shift.
- [Pinia store](src/stores/day.ts) — turns simulation events into the clock, selected request and messages from the boss.
- [Map](src/game/world.ts) and [renderer](src/game/draw.ts) — handle routes, screen layout and drawing on a 2D canvas.

I use [Pixel Objects](https://massolinii.it/projects/pixel-objects/) in two ways. A portrait in a panel is a web component like `<px-person look="elena"></px-person>`. On the map, the renderer draws the same character from cached animation frames.

## Run locally

Use Node.js 24 and npm. No server credentials or database are needed.

```sh
npm ci
npm run dev
```

Open [localhost:5175](http://localhost:5175). Run `npm run build` to type-check the project and create a production build.

## Replay a shift in tests

Run `npm test`. The [simulation tests](tests/day.test.ts) play through three seeded shifts without mounting Vue or waiting 90 seconds. They also check what happens when you miss a deadline, answer the same request twice or leave the team unattended.

To try another sequence, add a seed to `it.each`. To judge whether the pace feels right or the map is readable on a phone, play a round.

One more thing. Try typing `massolinii` during a shift.

## AI disclosure

I used AI tools during development to help with code, tests and documentation.

## Licence

[MIT](LICENSE) · [Massimiliano Esposito](https://massolinii.it)
