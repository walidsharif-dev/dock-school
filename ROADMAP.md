# Dock School roadmap

## Working today

Train 500 episodes with seed 29. The greedy policy delivers in 48 of 48 trials. Those runs repeat four familiar starts on one grid.

The 48 trials share one map and four starting cells. They do not measure performance in an unfamiliar yard.

## Next experiment

**Compare learning across seeds.** Keep the default yard and rewards. For seeds 7, 29 and 61 record greedy successes and mean successful steps after 100 and 500 episodes. Retain failures.

## Later possibilities

- Move one container and evaluate the frozen policy before any further training.
- Which layouts show a persistent gap between the learned policy and a full-map shortest path?

These are open research questions and proposals. Timing depends on the evidence and available contributors. [Share a finding](https://github.com/walidsharif-dev/dock-school/issues/new/choose) or see the [portfolio roadmap](https://github.com/walidsharif-dev/walidsharif-dev/blob/main/ROADMAP.md).
