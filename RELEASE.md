# Dock School v0.1.0

First experimental release candidate for this browser simulation. [Open Dock School](https://walidsharif-dev.github.io/dock-school/) or [watch the walkthrough](https://walidsharif-dev.github.io/dock-school/watch.html).

## Try it

Train 500 episodes with seed 29. The greedy policy delivers in 48 of 48 trials. Those runs repeat four familiar starts on one grid.

## Included

- A frozen-policy test before and after sealing the goal.
- A 36-second recording, English captions, transcript and still preview.
- A method note, public roadmap and reporting guides.

## Verify locally

Run `node build.mjs` with Node.js 24. The build checks the model and creates `dist/index.html`. Open the file in a modern browser for the offline experiment. The walkthrough and related projects use separate files.

**Scope.** The 48 trials share one map and four starting cells. They do not measure performance in an unfamiliar yard.
