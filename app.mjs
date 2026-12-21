import { columns, rows, start, goal, gates, cargo, directions, limit, bestAction, createLesson, trainOne, evaluate, rollout } from './engine.mjs'

const range = count => Array.from({ length: count }, (_, i) => i)
const xy = s => [(s % columns) * 80 + 40, Math.floor(s / columns) * 80 + 40]
const address = s => String.fromCharCode(65 + s % columns) + (1 + Math.floor(s / columns))
const pct = result => (100 * result.successes / result.trials).toFixed(1).replace(/\.0$/, '') + '%'
const compass = ['↑', '→', '↓', '←']

// Each corrugated container spans two or three bays. The drawing is generated
// from the obstacle list used by the movement model, including gate closures.
function container([x, y, w, h, colour], i) {
  const length = 80 * Math.max(w, h) - 10
  const palette = {
    steel: ['#a6bfcc', '#607d96', '#293e57'], sea: ['#74ddca', '#238f88', '#123d4b'],
    red: ['#ffbb85', '#c2603e', '#692f30']
  }
  const [hi, mid, lo] = palette[colour]
  return `<g transform="translate(${x * 80 + 5} ${y * 80 + 5})">
    <rect x="2" y="5" rx="3" width="${w * 80 - 9}" height="${h * 80 - 9}" fill="#000917" stroke="#040f18" stroke-width="4"/>
    <g transform="${h > w ? 'translate(70 0) rotate(90)' : ''}">
      <rect width="${length}" height="70" rx="2" fill="${lo}" stroke="${hi}" stroke-width="1.1"/>
      <rect x="3" y="3" width="${length - 6}" height="64" fill="${mid}"/>
      <rect x="3" y="3" width="${length - 6}" height="64" fill="url(#ds-iron)"/>
      ${range(Math.floor((length - 14) / 8)).map(n =>
          `<path d="M${8 + n * 8} 7v56" stroke="${lo}" stroke-width="3.7" opacity=".72"/>
           <path d="M${10 + n * 8} 7v56" stroke="${hi}" opacity=".52"/>`).join('')}
      <path d="M4 4h${length - 8}M4 66h${length - 8}" stroke="${hi}" stroke-width="2"/>
      <rect x="10" y="23" width="63" height="23" fill="${lo}" opacity=".95" rx="2"/>
      <text x="16" y="39" fill="#f4f2dd" font-size="13" font-weight="bold">NS·0${i + 1}</text>
      <path d="M${length - 9} 10v48" stroke="#f9efbf" stroke-dasharray="8 8" stroke-width="4"/>
    </g>
  </g>`
}

function scene() {
  return `<svg class="ds-scene" viewBox="-42 -34 804 544" role="img" aria-labelledby="ds-map-name ds-desc">
    <title id="ds-map-name">Container yard with a rover and a delivery pad</title>
    <desc id="ds-desc"></desc>
    <defs>
      <linearGradient id="ds-iron" x2="0" y2="1">
        <stop stop-color="#fff" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity=".02"/>
        <stop offset=".95" stop-color="#071323" stop-opacity=".27"/>
      </linearGradient>
      <radialGradient id="ds-pad"><stop stop-color="#ffc760" stop-opacity=".35"/><stop offset="1" stop-color="#ffb650" stop-opacity="0"/></radialGradient>
      <radialGradient id="ds-rover"><stop stop-color="#59ffe3" stop-opacity=".5"/><stop offset="1" stop-color="#59ffe3" stop-opacity="0"/></radialGradient>
      <pattern id="ds-grid" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M80 0H0V80" stroke="#345268" stroke-width="1.5" fill="none"/>
        <path d="M0 6V0H6M74 0h6v6M0 74v6h6M80 74v6h-6" stroke="#5d7b8c" fill="none"/>
        <circle cx="40" cy="40" r="2.1" fill="#476073"/>
      </pattern>
      <pattern id="ds-stripe" width="13" height="13" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
        <rect width="6.5" height="13" fill="#fdb663"/>
      </pattern>
    </defs>
    <g font-size="14" fill="#90aebb" text-anchor="middle">
      ${range(columns).map(x => `<text x="${x * 80 + 40}" y="-12">${String.fromCharCode(65 + x)}</text>`).join('')}
      ${range(rows).map(y => `<text x="-20" y="${y * 80 + 45}">${y + 1}</text>`).join('')}
    </g>
    <rect width="720" height="480" fill="url(#ds-grid)" stroke="#4b677d"/>
    <path d="M20 -3H-3v23M700 -3h23v23M-3 460v23h23M723 460v23h-23" stroke="#92bac8" fill="none" stroke-width="3"/>
    <path d="M731 167v66M-10 247v66M103 489h460" stroke="url(#ds-stripe)" stroke-width="7" opacity=".85"/>
    <path d="M22 492h54M645 492h54" stroke="#86d6c7" stroke-dasharray="5 8" stroke-width="3"/>
    ${cargo.map(container).join('')}
    <g transform="translate(680 200)">
      <circle r="59" fill="url(#ds-pad)"/>
      <rect x="-32" y="-32" width="64" height="64" rx="6" stroke="#ffcb72" fill="#ffc570" fill-opacity=".08" stroke-width="2.7" stroke-dasharray="20 11 5 11"/>
      <path d="M0 -20L18 -10V10L0 20L-18 10V-10ZM-18 -10L0 0L18 -10M0 0V20M-9 -15L9 -5" stroke="#ffd37d" fill="#553a19" stroke-width="3.2" stroke-linejoin="round"/>
    </g>
    <g id="ds-gates" visibility="hidden">
      ${gates.map(s => `<g transform="translate(${xy(s).join(' ')})"><rect x="-33" y="-32" width="66" height="64" rx="4" fill="#492729" stroke="#ffab7a" stroke-width="2"/><path d="M-14 -14L14 14M-14 14L14 -14" stroke="#ffa572" stroke-width="4"/></g>`).join('')}
    </g>
    <g id="ds-policy" fill="none" stroke="#75e8cd" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></g>
    <g stroke-linejoin="round" stroke-linecap="round" fill="none">
      <polyline id="ds-full-path" stroke="#70ebd6" stroke-width="3.5" stroke-dasharray="5 8" opacity=".72"/>
      <polyline id="ds-halo" stroke="#28efc5" stroke-width="15" opacity=".17"/>
      <polyline id="ds-track" stroke="#66ffe0" stroke-width="5.5"/>
      <circle id="ds-origin" r="11" fill="#0d2133" stroke="#74f8d8" stroke-width="4"/>
      <rect id="ds-inspect" x="-35" y="-35" width="70" height="70" rx="5" stroke="#e4fff7" stroke-opacity=".76" stroke-width="2"/>
    </g>
    <g id="ds-vehicle">
      <circle r="48" fill="url(#ds-rover)"/>
      <g id="ds-heading">
        <rect x="-23" y="-19" width="46" height="38" rx="7" fill="#041624" stroke="#5b7b85" stroke-width="1.7"/>
        ${[-20, 8].map(x => [-17, 2].map(y => `<rect x="${x}" y="${y}" width="12" height="15" fill="#203c4a" stroke="#769399" rx="2"/>`).join('')).join('')}
        <rect x="-16" y="-22" width="32" height="43" rx="7" fill="#dcefee" stroke="#f5fff5" stroke-width="2"/>
        <rect x="-12" y="-15" width="24" height="26" rx="4" fill="#143645"/>
        <path d="M-7 -2L0 -9L7 -2M0 -8V5" stroke="#60ffdc" stroke-width="3" fill="none"/>
        <path d="M-12 -22h8M4 -22h8" stroke="#ffc55c" stroke-width="5"/>
        <path d="M-10 17h20" stroke="#32877b" stroke-width="3"/>
      </g>
    </g>
  </svg>`
}

function layout() {
  return `<div class="ds-lab">
    <div class="ds-top">
      <div class="ds-board">
        <div class="ds-legend">
          <strong>Yard 03</strong>
          <span><b>→</b> Policy</span><span><b>●</b> Route</span><span><b>◇</b> Delivery</span>
        </div>
        ${scene()}
        <div class="ds-replay">
          <div class="ds-row">
            <select id="ds-mode" aria-label="Replay route" disabled>
              <option value="greedy">Greedy policy</option><option value="first">First attempt</option><option value="latest">Latest training run</option>
            </select>
            <button id="ds-play" disabled>Replay</button>
            <span id="ds-end">Ready</span>
          </div>
          <div class="ds-row">
            <input id="ds-time" aria-label="Replay step" type="range" min="0" max="0" value="0" disabled>
            <output id="ds-count" for="ds-time">0 / 0 steps</output>
          </div>
        </div>
      </div>
      <div class="ds-panel">
        <div class="ds-row"><strong>Rover training</strong><button id="ds-reset">Reset</button></div>
        <div class="ds-stats">
          <span><b id="ds-episodes">0</b>Episodes</span>
          <span><b id="ds-success">0%</b>Greedy success</span>
        </div>
        <div class="ds-actions">
          <button id="ds-go" class="primary">Train 500</button>
          <button id="ds-once">1 episode</button>
        </div>
        <p role="status" id="ds-status"></p>
        <div class="ds-settings">
          ${[['reward','Delivery reward',1,50,1], ['cost','Step cost',0,4,0.25], ['epsilon','Exploration',0,100,1]].map(([key,name,min,max,step]) =>
              `<label class="ds-range" for="ds-${key}">${name}<output id="ds-${key}-val" for="ds-${key}"></output>
                <input type="range" id="ds-${key}" min="${min}" max="${max}" step="${step}">
              </label>`).join('')}
          <div class="ds-inputs">
            <label>Seed <input id="ds-seed" type="number" step="1" required min="0" max="99999"></label>
            <label><input type="checkbox" id="ds-sealed"> Seal the goal</label>
          </div>
          <small>Changing a setting starts a fresh lesson.</small>
        </div>
      </div>
    </div>
    <div class="ds-values">
      <div>
        <strong>Action values</strong>
        <label><select id="ds-cell" aria-label="Inspect yard cell"></select></label>
      </div>
      <div id="ds-q"></div>
    </div>
    <p class="ds-note">Choose a cell to inspect the current Q-table. Each mint arrow marks the preferred move where values have changed. Ties follow compass order during evaluation.</p>
    <section class="ds-bench" aria-labelledby="ds-bench-title">
      <h2 id="ds-bench-title">Can the rover deliver?</h2>
      <p>Each policy gets 48 trials from the same four starting cells, with up to ${limit} steps per trial. Average steps count only successful deliveries.</p>
      <table>
        <thead><tr><th scope="col">Policy</th><th scope="col">Success</th><th scope="col">Failures</th><th scope="col">Avg steps</th></tr></thead>
        <tbody id="ds-results"></tbody>
      </table>
      <details>
        <summary>What happens in a lesson?</summary>
        <p>A lesson starts with four zero values for each cell, one for each direction. On each step the rover usually tries a move with the highest value. Exploration gives it a chance to try a random direction. Bumping into cargo costs a step.</p>
        <p>After each move the rover adjusts one value halfway towards the step reward plus 95% of the best value in the next cell. A delivery earns the bonus minus the step cost and ends the episode. The step limit cuts off an attempt without turning that cell into a goal.</p>
        <p>The greedy policy uses the current values with exploration off. The random policy ignores them. The shortest path uses a full yard map and breadth-first search. Only training updates the table. The first and latest replays show recorded training steps, while cell values always describe the current table.</p>
        <p>These runs test a familiar yard. A high success rate here says little about moving obstacles or a new layout. Seal the goal to see why even a well-trained policy can fail.</p>
      </details>
    </section>
  </div>`
}

export function mount(root) {
  root.innerHTML = layout()
  const el = key => root.querySelector('#ds-' + key)
  const graphic = root.querySelector('.ds-scene')
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let lesson = createLesson()
  let path = [start]
  let replayTimer = null
  let trainTimer = null
  let training = false

  const status = message => { el('status').textContent = message }
  const setXY = (id, state) => el(id).setAttribute('transform', `translate(${xy(state).join(' ')})`)

  function showValues() {
    const state = Number(el('cell').value)
    const values = lesson.table[state]
    setXY('inspect', state)
    el('q').innerHTML = values.map((v, dir) =>
      `<span class="${v === Math.max(...values) && values.some(x => x !== 0) ? 'ds-best' : ''}"><small><i aria-hidden="true">${compass[dir]}</i>${directions[dir]}</small>${v.toFixed(2)}</span>`
    ).join('')
  }

  function showPolicy() {
    el('policy').innerHTML = lesson.table.map((values, state) => {
      if (values.every(v => v === 0)) return ''
      const arrow = bestAction(values)
      return `<path transform="translate(${xy(state).join(' ')}) rotate(${arrow * 90})" d="M0 11V-11M-8 -3L0 -11L8 -3" opacity=".89"/>`
    }).join('')
    el('episodes').textContent = lesson.episodes.toLocaleString('en-AU')
    showValues()
  }

  function benchmark() {
    const report = evaluate(lesson)
    el('success').textContent = pct(report.greedy)
    el('results').innerHTML = [
      ['Greedy', report.greedy], ['Random', report.random], ['Shortest path', report.optimal]
    ].map(([name, result]) =>
      `<tr><th scope="row">${name}</th><td>${pct(result)}</td><td>${result.failures}</td><td>${result.meanSteps === null ? '—' : result.meanSteps.toFixed(1)}</td></tr>`
    ).join('')
    return report
  }

  function updateStep(step) {
    const state = path[step]
    const end = path.length - 1
    const trace = path.slice(0, step + 1).map(xy).join(' ')
    setXY('vehicle', state)
    const diff = step === 0 ? path[1] - state : state - path[step - 1]
    const dir = [-columns, 1, columns, -1].indexOf(diff)
    if (dir !== -1 || step === 0) el('heading').setAttribute('transform', `rotate(${dir < 0 ? 90 : dir * 90})`)
    el('track').setAttribute('points', trace)
    el('halo').setAttribute('points', trace)
    el('time').value = step
    el('count').textContent = `${step} / ${end} steps`
    el('end').textContent = end === 0 ? (training ? 'Training' : 'Ready') :
      step < end ? 'In transit' : state === goal ? 'Delivered' : 'Timed out'
    el('desc').textContent = `Rover at ${address(state)}. Delivery pad at ${address(goal)}. ${lesson.config.sealed ? 'All entrances are sealed.' : ''} Step ${step} of ${end}.${step === end && end > 0 ? ' ' + el('end').textContent + '.' : ''}`
  }

  function pause() {
    clearInterval(replayTimer)
    replayTimer = null
    el('play').textContent = 'Replay'
  }

  function play() {
    if (replayTimer !== null) { pause(); return }
    if (path.length < 2) return
    if (Number(el('time').value) === path.length - 1) updateStep(0)
    el('play').textContent = 'Pause'
    replayTimer = setInterval(() => {
      const next = Number(el('time').value) + 1
      updateStep(next)
      if (next >= path.length - 1) pause()
    }, 300)
  }

  function showRun(animate) {
    pause()
    const available = lesson.episodes > 0 && !training
    for (const name of ['mode', 'play', 'time']) el(name).disabled = !available
    const mode = el('mode').value
    path = !available ? [start] : mode === 'greedy' ? rollout(lesson) : lesson[mode]
    setXY('origin', path[0])
    el('full-path').setAttribute('points', path.map(xy).join(' '))
    el('time').max = path.length - 1
    if (animate && available && !reduceMotion.matches) {
      updateStep(0)
      play()
    } else updateStep(path.length - 1)
  }

  function stopTraining() {
    clearTimeout(trainTimer)
    training = false
    el('go').textContent = 'Train 500'
    el('once').disabled = false
  }

  function finish(count) {
    stopTraining()
    showPolicy()
    const { greedy } = benchmark()
    el('mode').value = count === 1 ? 'latest' : 'greedy'
    showRun(true)
    if (lesson.config.sealed) {
      status('No route. The pad is sealed, so every policy fails. Open it to start a new lesson.')
    } else if (count === 1) {
      status(`Latest attempt ${lesson.latest.at(-1) === goal ? 'delivered' : 'timed out'}. Train again to improve the policy.`)
    } else {
      status(`${greedy.successes} of ${greedy.trials} greedy trials delivered. Select “First attempt” to compare with the original run.`)
    }
  }

  function train(count) {
    if (training) { finish(0); return }
    if (!el('seed').reportValidity()) return
    training = true
    showRun(false)
    el('once').disabled = true
    el('go').textContent = 'Stop training'
    status('Updating action values. Success is measured after training.')
    const target = lesson.episodes + count
    function batch() {
      const end = Math.min(target, lesson.episodes + 20)
      while (lesson.episodes < end) trainOne(lesson)
      if (lesson.episodes === target) { finish(count); return }
      if (!reduceMotion.matches) showPolicy()
      else el('episodes').textContent = String(lesson.episodes)
      trainTimer = setTimeout(batch, 32)
    }
    batch()
  }

  function fresh(reset = false) {
    stopTraining()
    pause()
    if (reset) {
      const { seed, reward, cost, epsilon, sealed } = createLesson().config
      el('seed').value = seed
      el('reward').value = reward
      el('cost').value = cost
      el('epsilon').value = epsilon * 100
      el('sealed').checked = sealed
    }
    const valid = el('seed').validity.valid
    const sealed = el('sealed').checked
    lesson = createLesson({
      seed: valid ? Number(el('seed').value) : 0,
      epsilon: Number(el('epsilon').value) / 100,
      reward: Number(el('reward').value), cost: Number(el('cost').value), sealed
    })
    el('go').disabled = el('once').disabled = !valid
    for (const name of ['reward', 'cost', 'epsilon']) {
      el(name + '-val').textContent = el(name).value + (name === 'epsilon' ? '%' : '')
    }
    el('gates').setAttribute('visibility', sealed ? 'visible' : 'hidden')
    el('cell').innerHTML = range(columns * rows)
      .filter(s => s !== goal && !lesson.walls.has(s))
      .map(s => `<option value="${s}">${address(s)}</option>`).join('')
    el('cell').value = start
    el('mode').value = 'greedy'
    showRun(false)
    showPolicy()
    if (valid) benchmark()
    else {
      el('success').textContent = '—'
      el('results').innerHTML = '<tr><td colspan="4">Enter a valid seed to compare policies.</td></tr>'
    }
    status(!valid ? 'Use a whole-number seed from 0 to 99,999.' :
      sealed ? 'No route. Every entrance to the gold pad is sealed. Train to see the effect.' :
      'Watch one attempt or train 500 times to find the gold delivery pad.')
  }

  for (const key of ['reward', 'cost', 'epsilon', 'seed', 'sealed']) el(key).oninput = () => fresh()
  el('reset').onclick = () => fresh(true)
  el('go').onclick = () => train(500)
  el('once').onclick = () => train(1)
  el('mode').onchange = () => showRun(true)
  el('play').onclick = play
  el('time').onkeydown = event => {
    if (/^(Home|End|PageUp|PageDown|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/.test(event.key)) pause()
  }
  el('time').onpointerdown = pause
  el('time').oninput = () => { pause(); updateStep(Number(el('time').value)) }
  el('cell').onchange = showValues
  graphic.addEventListener('click', event => {
    const matrix = graphic.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    if (point.x < 0 || point.x >= columns * 80 || point.y < 0 || point.y >= rows * 80) return
    const state = Math.floor(point.x / 80) + Math.floor(point.y / 80) * columns
    if (state === goal || lesson.walls.has(state)) return
    el('cell').value = state
    showValues()
  })
  fresh(true)
  return () => { stopTraining(); pause() }
}
