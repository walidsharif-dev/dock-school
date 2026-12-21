# Dock School

Can a rover learn its route by trial and error?

**[Try Dock School](https://walidsharif-dev.github.io/dock-school/)** · [Night Shift portfolio](https://walidsharif-dev.github.io/night-shift/) · [Walid Sharif](https://github.com/walidsharif-dev)

[![Dock School running in a desktop browser](preview.jpg)](https://walidsharif-dev.github.io/dock-school/)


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

## Run and verify

Use Node.js 24. There are no package downloads, API keys or runtime dependencies. Run these commands from this repository.

```sh
node --test test.mjs verify-types.mjs
node build.mjs
```

Open `dist/index.html` directly for this experiment. To follow links between projects, serve sibling folders under their repository names or use the published sites. The preview in the release bundle includes all six pages in one file.

The build checks syntax, runtime data types and model behaviour before producing a self-contained HTML page. The Pages workflow tests pull requests. It publishes successful builds from main when Pages uses GitHub Actions. The standalone browser entry point is `app.mjs`, and `engine.mjs` contains the calculation model.

## Credits

Part of Walid Sharif’s Night Shift, developed with AI assistance from OpenAI Codex. The fictional data, graphics and interface were created for this project. The GitHub mark identifies the profile link and belongs to GitHub. No third-party runtime libraries, tracking scripts or hosted fonts are included.
