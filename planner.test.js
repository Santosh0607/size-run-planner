'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {summarize,parseSheet,parsePastedRow,share,sizes,maxRows,maxCount} = require('./planner')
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
test('Size shares round halfway values up to the nearest tenth', () => {
  assert.equal(share(23,80),'28.8%')
  assert.equal(share(41,80),'51.3%')
  assert.equal(share(1,3),'33.3%')
})
test('Size shares use the planned total and stay finite when it is zero', () => {
  assert.equal(share(45,144),'31.3%')
  const blank = summarize({version:1,name:'Blank',target:0,rows:[{color:'Navy',counts:sizes.map(()=>0)}]})
  assert.equal(share(blank.columns[0],blank.total),'0.0%')
  const single = summarize({...example(),rows:[{color:'Navy',counts:[0,0,15,0,0,0,0]}]})
  assert.equal(share(single.columns[2],single.total),'100.0%')
  const short = summarize({...example(),target:17})
  const over = summarize({...example(),target:8})
  assert.equal(share(short.columns[3],short.total),'40.0%')
  assert.equal(share(over.columns[3],over.total),'40.0%')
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
test('Pasted seven-size row maps to sizes and totals', () => {
  assert.deepEqual(parsePastedRow('2\t8\t20\t15\t9\t4\t2'),[2,8,20,15,9,4,2])
  for (const ending of ['','\n','\r\n']) {
    const counts = parsePastedRow('2\t8\t20\t15\t9\t4\t2'+ending)
    const summary = summarize({version:1,name:'Pasted',target:60,rows:[{color:'Blue',counts}]})
    assert.equal(summary.total,60)
    assert.deepEqual(summary.columns,[2,8,20,15,9,4,2])
  }
})
test('Single-cell paste is ignored and left to default behavior', () => {
  for (const raw of ['5','5\n','5\r\n','']) assert.equal(parsePastedRow(raw),null)
})
test('Invalid pasted rows are rejected cleanly', () => {
  for (const raw of [
    '-1\t8\t20\t15\t9\t4\t2',
    '2.5\t8\t20\t15\t9\t4\t2',
    'two\t8\t20\t15\t9\t4\t2',
    '2\t8\t\t15\t9\t4\t2',
    '2\t8\t20\t15\t9\t4\t'+(maxCount+1),
    '2\t8\t20\t15\t9\t4\t2\t1',
    '2\t8\t20\t15\t9\t4'
  ]) {
    assert.throws(()=>parsePastedRow(raw))
  }
  assert.throws(()=>parsePastedRow('2\t8\t20\t15\t9\t4\t'+(maxCount+1)),/whole number/)
  assert.throws(()=>parsePastedRow('2\t8\t20\t15\t9\t4\t2\t1\n'),/seven/)
  assert.throws(()=>parsePastedRow('2\t8\t20\t15'),/seven/)
})
