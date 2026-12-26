'use strict'
// Run the real app in a temporary directory. Exercise its controls without a server.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {execFileSync} = require('node:child_process')
const root = path.join(__dirname, '..')
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'ui-check-'))
const injected = `
<script>
addEventListener('load', async () => {
  function check(value, label) { if (!value) throw new Error(label) }
  const find = id => document.getElementById(id)
  const click = id => find(id).click()
  function change(item, value) {
    item.value = value
    item.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function select(id, value) {
    find(id).value = value
    find(id).dispatchEvent(new Event('change',{bubbles:true}))
  }
  let savedFile, bytes
  URL.createObjectURL = blob => { bytes = blob.size; return 'blob:fixture' }
  HTMLAnchorElement.prototype.click = function() { savedFile = this.download }
  const leaveBlocked = () => !window.dispatchEvent(new Event('beforeunload',{cancelable:true}))
  const fits = () => check(document.documentElement.scrollWidth <= window.innerWidth,
    'Document overflow at ' + window.innerWidth)
  try {
    fits()
    check(find('total').textContent === '144', 'Example quantity')
    check(!leaveBlocked(), 'Clean example should not block leaving')
    const xs = find('rows').rows[0].querySelectorAll('input')[1]
    change(xs,'8')
    check(find('balance').textContent === 'On target', 'Exact size total')
    check(leaveBlocked(), 'Edited quantities need a leave warning')
    click('add')
    const color = find('rows').rows[3].querySelector('input')
    change(color,'sand')
    check(find('save').disabled && find('error').textContent.includes('Duplicate'), 'Duplicate warning')
    change(color,'निलो')
    check(!find('save').disabled, 'Correct a color name')
    click('save')
    check(savedFile === 'size-run.json' && bytes > 150, 'JSON export')
    check(leaveBlocked(), 'Requested download may still be cancelled')
    check(find('paper').textContent.includes('150'), 'Print view')
    window.confirm = () => false
    click('new')
    check(find('total').textContent === '150' && leaveBlocked(),
      'Cancelled discard keeps the sheet and the warning')
    window.confirm = () => true
    click('new')
    check(!leaveBlocked(), 'Accepted New sheet clears the warning')
    check(find('total').textContent === '0', 'Blank order')
    check(find('legend').children[0].textContent.endsWith('0.0%'), 'Empty size share')
    const amounts = find('rows').rows[0].querySelectorAll('input[type=number]')
    change(amounts[0],'23')
    change(amounts[1],'57')
    check(find('total').textContent === '80' &&
      find('legend').children[0].textContent === 'XS · 23 · 28.8%', 'Rounded size share')
    fits()
    // Complete simulated local reads in a controlled order, without using disk timing.
    const deferred = () => { let finish, fail; const promise = new Promise((ok,no)=>{finish=ok;fail=no}); return {promise,finish,fail} }
    const input = (text) => find('file').onchange({target:{files:[{size:256,text}],value:'picked'}})
    const raw = name => JSON.stringify({version:1,name,target:0,rows:[{color:'Blue',counts:[0,0,0,0,0,0,0]}]})
    const first = deferred(), older = input(()=>first.promise)
    await input(()=>Promise.resolve(raw('Second order')))
    first.finish(raw('First order'))
    await older
    check(find('name').value === 'Second order', 'A slow older file replaced the newer order')
    check(!leaveBlocked(), 'Accepted local file clears the warning')
    const second = deferred(), pending = input(()=>second.promise)
    click('new')
    second.finish(raw('Old order'))
    await pending
    check(find('name').value === 'New order', 'A pending file undid New sheet')
    const third = deferred(), staleError = input(()=>third.promise)
    await input(()=>Promise.resolve(raw('Final order')))
    const status = find('feedback').textContent
    third.fail(new Error('Old read failed'))
    await staleError
    check(find('feedback').textContent === status, 'An obsolete read failure changed feedback')
    document.body.dataset.check = 'passed'
  } catch (error) {
    document.body.dataset.error = error.message
  }
})
</script>`
try {
  for (const file of ['style.css','app.js','planner.js']) {
    fs.copyFileSync(path.join(root,file), path.join(temp,file))
  }
  const page = fs.readFileSync(path.join(root,'index.html'),'utf8')
  const filename = path.join(temp,'index.html')
  fs.writeFileSync(filename, page.replace('</body>',injected+'</body>'))
  for (const width of [390,1280]) {
    const html = execFileSync(process.env.CHROME_BIN || 'google-chrome', [
      '--headless','--disable-background-networking','--no-first-run','--disable-dev-shm-usage',
      '--user-data-dir='+path.join(temp,'profile-'+width),'--window-size='+width+',900',
      '--dump-dom',require('node:url').pathToFileURL(filename).href
    ], {timeout:30000,encoding:'utf8',stdio:['ignore','pipe','pipe']})
    if (!html.includes('data-check="passed"')) {
      throw new Error(width+'px failed. '+(html.match(/data-error="([^"]+)"/)?.[1] || 'Page did not initialize.'))
    }
    console.log('Browser checks passed at '+width+'px')
  }
} finally {
  fs.rmSync(temp,{recursive:true,force:true})
}
