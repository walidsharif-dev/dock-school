import { test } from 'node:test'
import assert from 'node:assert/strict'
import { columns, rows, start, goal, gates, move, yard, qUpdate, shortestPath, bestAction, limit, createLesson, trainOne, evaluate, rollout } from './engine.mjs'

function trained(seed, episodes = 500, sealed = false) {
  const session = createLesson({ seed, sealed })
  for (let n = 0; n < episodes; n++) trainOne(session)
  return session
}

test('Hand-checked Q update, including terminal arrival', () => {
  // Old value 1 moves halfway to reward -1 + 0.9 × 4 = 2.6.
  assert.equal(qUpdate(1, -1, 4, false, 0.5, 0.9), 1.8)
  assert.equal(qUpdate(0, 19, 100, true), 9.5)
  assert.equal(bestAction([5, 5, 1, 5]), 0)
})

test('Wheels cannot cross cargo, gates or yard boundaries', () => {
  const walls = yard()
  assert.equal(move(0, 0, walls), 0)
  assert.equal(move(8, 1, walls), 8)
  assert.equal(move(start, 3, walls), start)
  assert.equal(move(start, 1, walls), start)
  assert.equal(move(start, 2, walls), start + columns)
  assert.equal(move(45, 2, walls), 45)
  assert.ok(gates.every(s => yard(true).has(s) && !walls.has(s)))
  for (let i = 0; i < columns * rows; i++) {
    if (walls.has(i)) continue
    for (let a = 0; a < 4; a++) {
      const next = move(i, a, walls)
      const dist = Math.abs(i % columns - next % columns) + Math.abs(Math.floor(i / columns) - Math.floor(next / columns))
      assert.ok(dist <= 1 && next >= 0 && next < columns * rows && !walls.has(next))
    }
  }
})

test('Benchmarks share a 48-attempt schedule and 48-step limit', () => {
  const lesson = createLesson()
  assert.equal(limit, 48)
  assert.equal(rollout(lesson).length, limit + 1)
  assert.equal(shortestPath(lesson.walls).length - 1, 13)
  assert.equal(shortestPath(lesson.walls, goal).length, 1)
  const metrics = evaluate(lesson)
  for (const method of Object.values(metrics)) {
    assert.equal(method.trials, 48)
    assert.equal(method.successes + method.failures, 48)
  }
  assert.equal(metrics.greedy.successes, 0)
  assert.equal(metrics.greedy.meanSteps, null)
  assert.equal(metrics.optimal.meanSteps, 11)
})

test('Same seed and settings reproduce actual trajectories and learned values', () => {
  const a = trained(29)
  const b = trained(29)
  assert.deepEqual(a.table, b.table)
  assert.deepEqual(a.first, trained(29, 1).latest)
  assert.deepEqual(a.latest, b.latest)
  assert.notDeepEqual(a.first, trained(30, 1).first)
  assert.equal(a.episodes, 500)
  assert.equal(rollout(a).at(-1), goal)
  assert.equal(rollout(a).length - 1, 13)
})

test('Evaluation cannot update values, counters or the training random stream', () => {
  const a = trained(29, 15)
  const b = trained(29, 15)
  a.table.forEach(row => Object.freeze(row))
  Object.freeze(a.table)
  assert.deepEqual(evaluate(a), evaluate(a))
  assert.deepEqual(a.table, b.table)
  assert.equal(a.episodes, b.episodes)
  assert.equal(a.random(), b.random())
})

test('Learned policy beats random walking across fixed seeds', () => {
  for (const seed of [0, 1, 7, 29, 42, 151, 911, 91782]) {
    const { greedy, random, optimal } = evaluate(trained(seed))
    assert.ok(greedy.successes > random.successes)
    assert.equal(greedy.successes, 48)
    assert.ok(greedy.meanSteps >= optimal.meanSteps)
  }
})

test('Sealed goal has no route and no successful trials', () => {
  const lesson = trained(29, 500, true)
  assert.equal(shortestPath(lesson.walls), null)
  for (const metrics of Object.values(evaluate(lesson))) {
    assert.equal(metrics.successes, 0)
    assert.equal(metrics.meanSteps, null)
    assert.equal(metrics.failures, 48)
  }
  assert.equal(lesson.latest.length, limit + 1)
})

test('Lesson configuration and new table validation', () => {
  for (const cfg of [{ cost: -1 }, { reward: NaN }, { epsilon: 1.1 }, { seed: 1.5 }]) {
    assert.throws(() => createLesson(cfg), RangeError)
  }
  const lesson = createLesson()
  assert.equal(lesson.episodes, 0)
  assert.ok(lesson.table.flat().every(v => v === 0))
  const changes = [{ reward: 10 }, { cost: 2 }, { epsilon: 1 }]
  for (const change of changes) {
    const other = createLesson(change)
    for (let n = 0; n < 100; n++) trainOne(other)
    assert.notDeepEqual(other.table, trained(29, 100).table)
  }
})

test('A frozen policy responds to a changed yard without relearning during evaluation', () => {
  const lesson = trained(29)
  const table = structuredClone(lesson.table)
  const reference = evaluate(lesson)
  assert.equal(reference.greedy.meanSteps, 11)
  assert.equal(reference.random.successes, 1)
  lesson.walls = yard(true)
  for (const policy of Object.values(evaluate(lesson))) {
    assert.equal(policy.successes, 0)
    assert.equal(policy.meanSteps, null)
  }
  lesson.walls = yard(false)
  assert.deepEqual(evaluate(lesson), reference)
  assert.deepEqual(lesson.table, table)
})
