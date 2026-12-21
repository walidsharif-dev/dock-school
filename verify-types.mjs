import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as engine from './engine.mjs'
import {mount} from './app.mjs'

test('Browser module contract and runtime result types',()=>{
  assert.equal(typeof mount,'function')
  const number=v=>assert.ok(typeof v==='number' && Number.isFinite(v))
  const point=p=>{assert.ok(Array.isArray(p));assert.equal(p.length,2);p.forEach(number)}
  if(engine.simulate){
    for(const closed of [true,false]){
      const shift=engine.simulate({closed})
      number(shift.limit);number(shift.duration);number(shift.delivered)
      assert.equal(typeof engine.traceHash(shift),'string')
      for(const robot of shift.robots){
        assert.equal(typeof robot.status,'string')
        assert.equal(typeof robot.id,'string')
        robot.path.forEach(point);number(robot.arrival)
      }
    }
  }else if(engine.solve){
    const result=engine.solve(3,4,3,4)
    assert.equal(typeof result.reachable,'boolean')
    for(const k of ['radius','inner','outer','shoulder','elbow','x','y'])number(result[k])
  }else if(engine.evaluate){
    const values=engine.evaluate(engine.createLesson())
    for(const k of ['greedy','random','optimal']){
      const v=values[k];number(v.trials);number(v.successes);number(v.failures)
      if(v.meanSteps!==null)number(v.meanSteps)
    }
  }else if(engine.analyse){
    const {result}=engine.analyse(engine.baseline)
    for(const k of ['margin','net','payback','operatingVolume','recoveryVolume'])number(result[k])
    result.cash.forEach(number)
  }else if(engine.readTrace){
    const trace=engine.readTrace(engine.example)
    assert.equal(typeof trace.source,'string');number(trace.duration)
    trace.data.forEach(path=>path.forEach(point))
  }else assert.fail('Unrecognised project module')
})
