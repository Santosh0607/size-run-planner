'use strict'

const sizes = ['XS','S','M','L','XL','2XL','3XL']
const maxRows = 16
const maxCount = 9999
function whole(n, limit) {
  return Number.isSafeInteger(n) && n >= 0 && n <= limit
}
function checkText(s, limit) {
  return typeof s === 'string' && s.trim() && s.length <= limit && !/[\u0000-\u001f\u007f]/.test(s)
}
function summarize(sheet) {
  if (sheet?.version !== 1 || !Array.isArray(sheet.rows) ||
      !sheet.rows.length || sheet.rows.length > maxRows) {
    throw new Error('Use a SizeRun v1 file with 1–16 colors.')
  }
  if (!checkText(sheet.name,70)) throw new Error('Give the order a name of up to 70 characters.')
  if (!whole(sheet.target,2000000)) throw new Error('Use a target from 0 to 2,000,000 whole pieces.')
  const names = new Set()
  const columns = sizes.map(()=>0)
  const totals = sheet.rows.map((row,i) => {
    if (!checkText(row?.color,32)) throw new Error('Enter a color name in row '+(i+1)+'.')
    const key = row.color.trim().normalize('NFC').toLowerCase()
    if (names.has(key)) throw new Error('Duplicate color in row '+(i+1)+'. Combine quantities or choose a distinct name.')
    names.add(key)
    if (!Array.isArray(row.counts) || row.counts.length !== sizes.length) {
      throw new Error('Each color must have seven size quantities.')
    }
    let total = 0
    for (let n=0; n<sizes.length; n++) {
      const count = row.counts[n]
      if (!whole(count,maxCount)) throw new Error('Row '+(i+1)+', '+sizes[n]+' needs a whole number from 0 to 9,999.')
      columns[n] += count
      total += count
    }
    return total
  })
  const total = totals.reduce((a,b)=>a+b,0)
  return {totals, columns, total, difference:total-sheet.target}
}
function share(count, total) {
  // Round in tenths of a percent so exact ties such as 23 of 80 round up.
  const tenths = total > 0 ? Math.round(count * 1000 / total) : 0
  return (tenths / 10).toFixed(1) + '%'
}
function parsePastedRow(text) {
  if (typeof text !== 'string' || !text.includes('\t')) return null
  const cells = text.replace(/[\r\n]+$/, '').split('\t')
  if (cells.length !== sizes.length) {
    throw new Error('Pasted row needs exactly seven tab-separated quantities (XS to 3XL).')
  }
  return cells.map((cell,n) => {
    const value = cell.trim()
    const count = /^\d+$/.test(value) ? Number(value) : NaN
    if (!whole(count,maxCount)) {
      throw new Error('Pasted '+sizes[n]+' must be a whole number from 0 to 9,999.')
    }
    return count
  })
}
function parseSheet(text) {
  if (typeof text !== 'string' || text.length > 65536) throw new Error('Open a SizeRun JSON file under 64 KB.')
  const data = JSON.parse(text)
  summarize(data)
  return {version:1, name:data.name, target:data.target,
    rows:data.rows.map(row=>({color:row.color, counts:row.counts.slice()}))}
}
if (typeof module !== 'undefined') module.exports = {summarize,parseSheet,parsePastedRow,share,sizes,maxRows,maxCount}
