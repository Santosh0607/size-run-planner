'use strict'

const $ = id => document.getElementById(id)
const colors = ['#94b5a5','#348572','#074438','#d8ae47','#cf6446','#8d5870','#4c5f89']
const example = {version:1, name:'Club hoodies · winter run',target:150,rows:[
  {color:'Forest',counts:[2,8,20,15,9,4,2]},
  {color:'Charcoal',counts:[2,6,14,14,10,3,1]},
  {color:'Sand',counts:[1,5,11,8,6,2,1]}
]}
let dirty = false, sheet, summary
let importEpoch = 0
function warnBeforeUnload(event) {
  event.preventDefault()
  event.returnValue = true
}
function setDirty(changed) {
  if (dirty === changed) return
  dirty = changed
  if (dirty) window.addEventListener('beforeunload',warnBeforeUnload)
  else window.removeEventListener('beforeunload',warnBeforeUnload)
}
function cell(row,value,tag='td') {
  const node = document.createElement(tag)
  node.textContent = value
  row.append(node)
  return node
}
function blankRow(color) { return {color,counts:sizes.map(()=>0)} }
function populate(data, changed = false) {
  $('name').value = data.name
  $('target').value = data.target
  $('rows').replaceChildren()
  data.rows.forEach(addRow)
  setDirty(changed)
  update()
}
function addRow(data) {
  const row = $('rows').insertRow()
  const color = document.createElement('input')
  color.maxLength = 32
  color.value = data.color
  cell(row,'','th').append(color)
  for (const [j,count] of data.counts.entries()) {
    const field = document.createElement('input')
    field.type = 'number'
    field.min = 0
    field.max = maxCount
    field.value = count || ''
    field.placeholder = '0'
    cell(row,'').append(field)
    if (j === 0) field.onpaste = pasteRow
  }
  cell(row,'')
  const remove = document.createElement('button')
  remove.textContent = '×'
  remove.onclick = () => {
    if ([...row.querySelectorAll('input[type=number]')].some(el=>el.valueAsNumber>0)
        && !confirm('Remove this color and all its quantities?')) return
    row.remove()
    onEdit()
    $('add').focus()
  }
  cell(row,'').append(remove)
}
function readNumber(field, allowBlank=false) {
  if (field.validity.badInput) return NaN
  return allowBlank && !field.value ? 0 : field.valueAsNumber
}
function update() {
  const rows = [...$('rows').rows]
  $('add').disabled = rows.length >= maxRows
  const data = rows.map((row,i) => {
    const [color,...fields] = row.querySelectorAll('input')
    color.setAttribute('aria-label','Color '+(i+1))
    const label = color.value.trim() || 'Row '+(i+1)
    const remove = row.querySelector('button')
    remove.disabled = rows.length === 1
    remove.setAttribute('aria-label','Remove '+label)
    const counts = fields.map((field,j) => {
      field.setAttribute('aria-label',label+' '+sizes[j])
      return readNumber(field,true)
    })
    return {color:color.value,counts}
  })
  sheet = {version:1,name:$('name').value,target:readNumber($('target')),rows:data}
  $('error').textContent = ''
  try { summary = summarize(sheet) }
  catch (error) { summary = null; $('error').textContent = error.message }
  $('save').disabled = $('print').disabled = !summary
  rows.forEach((row,i)=>{row.cells[sizes.length+1].textContent = summary?.totals[i] ?? '–'})
  $('totals').replaceChildren()
  $('strip').replaceChildren()
  $('legend').replaceChildren()
  $('paper').replaceChildren()
  $('total').textContent = summary?.total ?? '–'
  if (!summary) { $('balance').textContent='Check inputs'; return }
  const {total,columns,difference} = summary
  const balance = difference===0 ? 'On target' : Math.abs(difference)+(difference<0?' short':' over')
  $('balance').textContent = balance
  $('balance').dataset.mode = difference>0?'over':difference<0?'short':'exact'
  cell($('totals'),'All colors','th')
  columns.forEach((count,j)=>{
    cell($('totals'),count)
    const block = document.createElement('div')
    block.style.flex = String(count)
    block.style.background = colors[j]
    $('strip').append(block)
    const label = document.createElement('span')
    const key = document.createElement('i')
    key.style.background = colors[j]
    label.append(key, sizes[j]+' · '+count+' · '+share(count,total))
    $('legend').append(label)
  })
  cell($('totals'),total)
  cell($('totals'),'')
  cell($('paper'),sheet.name,'h1')
  cell($('paper'),'Target '+sheet.target+'   /   Planned '+total+'   /   '+balance,'p')
  const table = document.createElement('table')
  const head = table.createTHead().insertRow()
  for (const title of ['Color',...sizes,'Total']) cell(head,title,'th')
  const body = table.createTBody()
  for (const [i,r] of data.entries()) {
    const row = body.insertRow()
    for (const val of [r.color,...r.counts,summary.totals[i]]) cell(row,val)
  }
  const totals = table.createTFoot().insertRow()
  for (const val of ['All',...columns,total]) cell(totals,val,'th')
  $('paper').append(table)
}
function onEdit() {
  setDirty(true)
  $('feedback').textContent = 'Unsaved changes. Save JSON to keep a local copy.'
  update()
}
function pasteRow(event) {
  const text = event.clipboardData?.getData('text/plain')
  if (typeof text !== 'string' || !text.includes('\t')) return
  event.preventDefault()
  let counts
  try { counts = parsePastedRow(text) }
  catch (error) {
    $('error').textContent = error.message
    return
  }
  const fields = [...event.currentTarget.closest('tr').querySelectorAll('input[type=number]')]
  fields.forEach((field,i) => { field.value = counts[i] || '' })
  onEdit()
}
for (const title of ['Color',...sizes,'Total','']) cell($('head'),title,'th')
for (const key of ['name','target','rows']) $(key).oninput = onEdit
$('add').onclick = () => {
  addRow(blankRow(''))
  onEdit()
  $('rows').lastElementChild.querySelector('input').focus()
}
function replaceOK() { return !dirty || confirm('Discard unsaved changes to this sheet?') }
$('new').onclick = () => {
  if (!replaceOK()) return
  ++importEpoch
  populate({version:1,name:'New order',target:0,rows:[blankRow('Color 1')]})
  $('feedback').textContent = 'New sheet. Set a target and fill in quantities.'
  $('name').select()
}
$('load').onclick = () => $('file').click()
$('file').onchange = async e => {
  const file = e.target.files[0]
  if (!file) return
  const epoch = ++importEpoch
  e.target.value = ''
  try {
    if (file.size > 65536) throw new Error('Choose a JSON file under 64 KB.')
    const text = await file.text()
    if (epoch !== importEpoch) return
    const incoming = parseSheet(text)
    if (!replaceOK()) return
    populate(incoming)
    $('feedback').textContent = 'Sheet loaded from this device.'
  } catch (error) {
    if (epoch !== importEpoch) return
    $('feedback').textContent = 'Current sheet kept. '+(error instanceof SyntaxError ? 'Choose a valid SizeRun JSON file.' : error.message)
  }
}
$('save').onclick = () => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(sheet,null,2)],{type:'application/json'}))
  link.download = 'size-run.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  $('feedback').textContent = 'Download requested. Check your saved file before closing.'
  // A download can be cancelled, so keep the change guard active.
}
$('print').onclick = () => window.print()
populate(example)
