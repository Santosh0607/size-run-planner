'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {summarize,parseSheet,sizes,maxRows} = require('./planner')
const example = () => ({version:1, name:'Practice shirts', target:15, rows:[
  {color:'निलो',counts:[1,2,3,4,0,1,0]},
  {color:'Red',counts:[0,0,0,2,1,0,1]}
]})
test('Reconcile row totals with size totals', () => {
  assert.deepEqual(summarize(example()),{totals:[11,4],columns:[1,2,3,6,1,1,1],total:15,difference:0})
})
test('Shortfalls and overruns have different signs', () => {
  assert.equal(summarize({...example(),target:17}).difference,-2)
  assert.equal(summarize({...example(),target:8}).difference,7)
})
test('Reject malformed, oversized and incompatible files', () => {
  for (const raw of ['{','null','[]',' '.repeat(65537),JSON.stringify({...example(),version:2})]) {
    assert.throws(()=>parseSheet(raw))
  }
})
test('A valid file round trips in Unicode and ignores unrelated fields', () => {
  assert.deepEqual(parseSheet(JSON.stringify({...example(),extra:32})),example())
})
test('Duplicate names and incomplete rows cannot silently distort totals', () => {
  const sheet = example()
  sheet.rows[0].color = ' red '
  assert.throws(()=>summarize(sheet),/Duplicate/)
  sheet.rows[0].color = 'Blue'
  sheet.rows[0].counts.pop()
  assert.throws(()=>summarize(sheet),/seven/)
})
test('Only bounded integer quantities are allowed', () => {
  for (const value of [-1,2.5,null,Infinity,'9',10000]) {
    const order = example()
    order.rows[1].counts[1] = value
    assert.throws(()=>summarize(order))
  }
})
test('Maximum supported sheet stays within integer precision', () => {
  const row = i=>({color:'Shade '+i,counts:sizes.map(()=>9999)})
  const rows = Array.from({length:maxRows},(_,i)=>row(i))
  assert.equal(summarize({...example(),rows}).total,maxRows*7*9999)
  rows.push(row(22))
  assert.throws(()=>summarize({...example(),rows}))
})
