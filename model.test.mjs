import test from 'node:test'
import assert from 'node:assert/strict'
import {groups, forecast, validate} from './app/model.ts'

const model = {}
for (const {col, rows} of groups) {
  for (const r of rows) model[col+r] = 0
}
for (const c of 'CDE') {
  for (const r of [7,17,18,19,20,21,22,24,25,26,29]) model[c+r] = 1
}
model.C34 = Date.UTC(2028,1,1)/86400000+25569
model.XC7 = 30

test('Leap year calendar, investment and payback',()=>{
  assert.equal(validate(model),'')
  const rows = forecast(model)
  assert.equal(rows.length,37)
  assert.equal(rows[0].cash,-30)
  assert.equal(rows[1].cups,29)
  assert.equal(rows[1].cash,-1)
  assert.equal(rows[2].cash,30)
  assert.equal(forecast(model,1)[0].cash,0)
})
test('Invalid rates, mix, date, price and capacity',()=>{
  for(const change of [{D21:2},{E26:0},{C34:model.C34+1},{C7:0},{D29:0},{C35:.6,C36:.6},{E8:NaN}])
    assert.ok(validate({...model,...change}))
})
test('Closed month has no break-even volume',()=>{
  assert.equal(forecast({...model,D21:0,D22:0})[1].bep,null)
})
