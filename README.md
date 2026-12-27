# Dock School · Q-learning rover simulator

Train 500 episodes with seed 29. The greedy policy delivers in 48 of 48 trials. Those runs repeat four familiar starts on one grid.

**[Try Dock School](https://walidsharif-dev.github.io/dock-school/)** · [Watch the 36-second film](https://walidsharif-dev.github.io/dock-school/watch.html) · [Transcript](media/TRANSCRIPT.md) · [Release notes](RELEASE.md)

[![A rover policy drawn as arrows between containers and the delivery pad](media/cover.jpg)](https://walidsharif-dev.github.io/dock-school/)

## Try the lesson

Choose **1 episode** to watch the rover’s first training run, or **Train 500** to learn in short batches. Switch between the first attempt, latest training run and current greedy policy. Scrub through the steps. Select a yard cell on the map or in the keyboard-accessible menu to inspect its four current action values.

For a second experiment, select **Seal the goal**. The barriers close all three entrances to I3. Even a rover with a complete map cannot deliver. Each setting change starts a fresh lesson. **Reset** restores the original settings.

## How the model learns

A nine-column, six-row grid represents the fictional yard. The state is the rover’s cell. Each decision attempts a one-cell move north, east, south or west. A collision with cargo, a barrier or the yard boundary leaves the rover in place and still costs one step. No value is supplied by the path planner.

For each observed transition the learner applies tabular Q-learning.

```text
target = reward + 0.95 × max(next action values)
new value = old value + 0.5 × (target − old value)
```

The reward is the negative step cost plus the delivery bonus on arrival. Delivery ends the episode and removes the future-value term. A 48-step time limit truncates sampling without making the last cell terminal. The exploration slider sets the chance of choosing a uniformly random action. Otherwise the learner picks a highest-valued action, breaking ties randomly during training. The default seed is 29. Training and evaluation use separate seeded random streams.

## What the comparison measures

Each policy runs 12 trials from each of A4, A1, A6 and D2 on the same map with the same time limit. Greedy evaluation freezes the table, switches exploration off and breaks ties in compass order. The random policy walks without using learned values. A breadth-first search with full map access supplies an independent shortest-path reference. Success means reaching I3 within 48 steps. The mean step count excludes failures. A dash means no trial succeeded.

With default settings after 500 episodes, the deterministic evaluation yields 48 greedy deliveries in 48 trials, averaging 11 steps. Random walking achieves one delivery in 48 trials. The shortest-path reference also averages 11 steps. Changing the seed or settings can change the results. The benchmark repeats four familiar start positions, so it does not measure generalisation, independent real-world trials or operational safety.

## Next experiment

Freeze a trained policy, move a container and evaluate the original table before and after a fixed number of new training episodes. Compare recovery time across seeds while keeping the test starts and step limit constant.

The simulation, yard illustration and controls are local. No third-party model, dataset or runtime service is required.

The seeded generator uses the [Mulberry32 algorithm described by Tommy Ettinger](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c).

## When the score stops changing

With the default yard and rewards, train separate lessons with seeds 7, 29 and 61. At both 100 and 500 episodes each greedy policy delivers in 48 of 48 evaluation runs and averages 11 steps. The same four starts repeat in each evaluation. This score cannot tell the trained policies apart on unfamiliar layouts.

Try the [Autonomous Vision Lab](https://huggingface.co/spaces/walidsharif-dev/autonomous-vision-lab) and keep the detector fixed while changing the scene. What would a test have to vary to reveal a weakness in either model?

[Innovation Laboratory](https://walidsharif.com/lab/)

## Run and verify

Use Node.js 24. The build needs no package downloads, hosted model or API key.

```sh
node --test test.mjs verify-types.mjs
node build.mjs
```

[The model](engine.mjs) calculates the result. [The interface](app.mjs) reads inputs and draws the view. [The build](build.mjs) combines both with the styles and shell into `dist/index.html`. Open that file directly for a single experiment. For the full journey, serve sibling project folders under their repository names. [Setup and feedback](CONTRIBUTING.md) explains how.

[Full screenshot](preview.jpg) · [Animated excerpt](media/preview.webp) · [Download MP4](media/demo.mp4) · [English captions](media/demo.vtt)

## What comes next

Keep the default yard and rewards. For seeds 7, 29 and 61 record greedy successes and mean successful steps after 100 and 500 episodes. Retain failures.

[Roadmap](ROADMAP.md) · [Issues](https://github.com/walidsharif-dev/dock-school/issues) · [Security](SECURITY.md) · [Changes](CHANGELOG.md) · [Editorial Policy](https://walidsharif.com/editorial-policy/)

## Credits

This fictional experiment is part of [Night Shift](https://walidsharif-dev.github.io/night-shift/), a portfolio by [Walid Sharif](https://walidsharif.com/) in Perth, Western Australia. The project uses simulated data. The GitHub mark identifies the profile link and belongs to GitHub. The recording shows the local application with simulated inputs. The code and artwork have no general reuse licence.
