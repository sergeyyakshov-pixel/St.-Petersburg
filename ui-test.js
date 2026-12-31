import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const nodes={}
const ctx=vm.createContext({document:{getElementById(id){return nodes[id]??={innerHTML:'',value:'',showModal(){this.open=true}}},documentElement:{hasAttribute(){return false}}},location:{hostname:'sergeyyakshov-pixel.github.io'},setInterval(){},scrollTo(){},window:{}})
vm.runInContext(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0],ctx)
const run=code=>vm.runInContext(code,ctx)
assert.equal(run('people.length'),146)
for(let i=0;i<6;i++)run('go('+i+')')
run("go(1)")
assert.equal(nodes.results.innerHTML.match(/<button/g).length,50)
run("go(2);q='neva_max';results()")
assert(nodes.results.innerHTML.includes("Neva_Max"))
run("act(0)")
for(let a of ['Cash','Role','Warn','Car'])run("$('type').value='"+a+"';fields()")
console.log('UI OK')
