// Dock School. Position is the state. North, east, south, west are actions.
// The UI never supplies the learner with the shortest path or the wall layout.
export const columns = 9
export const rows = 6
export const goal = 26
export const start = 27
export const limit = 48
export const directions = ['North', 'East', 'South', 'West']
export const cargo = [
  // Column, row, span across, span down, paint
  [1, 1, 1, 3, 'steel'], [4, 0, 2, 1, 'sea'], [6, 1, 1, 2, 'red'],
  [4, 2, 1, 3, 'sea'], [2, 4, 2, 1, 'red'], [6, 4, 2, 1, 'steel']
]
const starts = [start, 0, 45, 12]
const defaults = { reward: 20, cost: 1, epsilon: 0.25, seed: 29, sealed: false }
const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]]
export const gates = [17, 25, 35]

export function yard(sealed = false) {
  const walls = new Set(sealed ? gates : [])
  for (const [x, y, w, h] of cargo) {
    for (let i = x; i < x + w; ++i) {
      for (let j = y; j < y + h; ++j) walls.add(j * columns + i)
    }
  }
  return walls
}

// Blocked actions use one step and leave the rover where it is.
export function move(state, action, walls) {
  const x = state % columns + steps[action][0]
  const y = Math.floor(state / columns) + steps[action][1]
  const next = y * columns + x
  return x < 0 || x >= columns || y < 0 || y >= rows || walls.has(next) ? state : next
}

export function qUpdate(old, reward, bestNext, terminal, alpha = 0.5, gamma = 0.95) {
  const target = reward + (terminal ? 0 : gamma * bestNext)
  return old + alpha * (target - old)
}

// Mulberry32. Each training and evaluation stream holds independent state.
function randomFrom(seed) {
  let word = seed >>> 0
  return () => {
    word = (word + 0x6d2b79f5) >>> 0
    let t = Math.imul(word ^ (word >>> 15), 1 | word)
    t = (t ^ (t + Math.imul(t ^ (t >>> 7), 61 | t))) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createLesson(overrides = {}) {
  const config = { ...defaults, ...overrides }
  if (!Number.isFinite(config.reward) || config.reward < 0 ||
      !Number.isFinite(config.cost) || config.cost < 0 ||
      !Number.isFinite(config.epsilon) || config.epsilon < 0 || config.epsilon > 1 ||
      !Number.isInteger(config.seed) || config.seed < 0 || config.seed > 99999) {
    throw new RangeError('Check the lesson settings.')
  }
  return {
    config, walls: yard(config.sealed), random: randomFrom(config.seed),
    table: Array.from({ length: columns * rows }, () => [0, 0, 0, 0]),
    episodes: 0, first: null, latest: null
  }
}

// Evaluation breaks ties by compass order. Training samples tied best actions.
export function bestAction(values, random) {
  const top = Math.max(...values)
  if (!random) return values.indexOf(top)
  const tied = []
  for (let i = 0; i < 4; i++) if (values[i] === top) tied.push(i)
  return tied[Math.floor(random() * tied.length)]
}

export function trainOne(lesson) {
  const { config, walls, random, table } = lesson
  let state = starts[lesson.episodes % starts.length]
  const path = [state]
  for (let i = 0; i < limit && state !== goal; i++) {
    const action = random() < config.epsilon ? Math.floor(random() * 4) : bestAction(table[state], random)
    const next = move(state, action, walls)
    const reward = (next === goal ? config.reward : 0) - config.cost
    // The 48-step cap is a sampling cut-off. Only delivery ends the task.
    table[state][action] = qUpdate(table[state][action], reward, Math.max(...table[next]), next === goal)
    state = next
    path.push(state)
  }
  lesson.episodes++
  if (lesson.episodes === 1) lesson.first = path
  lesson.latest = path
  return path
}

// Independent breadth-first search for the full-information reference.
export function shortestPath(walls, origin = start) {
  const queue = [[origin]]
  const seen = new Set([origin])
  for (const path of queue) {
    const cur = path[path.length - 1]
    if (cur === goal) return path
    for (let action = 0; action < 4; ++action) {
      const next = move(cur, action, walls)
      if (seen.has(next)) continue
      queue.push([...path, next])
      seen.add(next)
    }
  }
  return null
}

export function rollout(lesson, origin = start, random = null) {
  let state = origin
  const path = [state]
  for (let i = 0; i < limit && state !== goal; i++) {
    const action = random ? Math.floor(random() * 4) : bestAction(lesson.table[state])
    state = move(state, action, lesson.walls)
    path.push(state)
  }
  return path
}

export function evaluate(lesson) {
  const random = randomFrom(lesson.config.seed ^ 0x527ea)
  const reference = starts.map(origin => shortestPath(lesson.walls, origin))
  const paths = { greedy: [], random: [], optimal: [] }
  for (let i = 0; i < 48; i++) {
    const index = i % starts.length
    const origin = starts[index]
    paths.greedy.push(rollout(lesson, origin))
    paths.random.push(rollout(lesson, origin, random))
    paths.optimal.push(reference[index])
  }
  function summarise(trials) {
    const hits = trials.filter(path => path && path.length <= limit + 1 && path[path.length - 1] === goal)
    return {
      trials: trials.length, successes: hits.length, failures: trials.length - hits.length,
      meanSteps: hits.length ? hits.reduce((sum, path) => sum + path.length - 1, 0) / hits.length : null
    }
  }
  return { greedy: summarise(paths.greedy), random: summarise(paths.random), optimal: summarise(paths.optimal) }
}
