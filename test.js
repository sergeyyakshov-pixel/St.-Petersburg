import {DatabaseSync} from 'node:sqlite'
import worker from './dist/server/index.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
const DB={prepare(sql){const stmt={run:(...v)=>db.prepare(sql).run(...v),get:(...v)=>db.prepare(sql).get(...v),all:(...v)=>db.prepare(sql).all(...v)};let params=[];return {bind(...v){params=v;return this},run(){return stmt.run(...params)},first(){return stmt.get(...params)},all(){return {results:stmt.all(...params)}}}},batch(v){for(const x of v)x.run()}}
let key=''
async function call(user,payload){const res=await worker.fetch(new Request('https://x/'+(user?'api':'sync'),{method:'POST',headers:{'content-type':'application/json',...(user?{'x-spb':'1','oai-authenticated-user-id':user}:{'x-spb-key':key})},body:JSON.stringify(payload)}),{DB});return res.json()}
assert((await call('owner',{})).setup)
assert.equal((await call('owner',{op:'claim'})).me.role,'owner')
assert((await call('guest',{})).locked)
const sync={num:3,job:'job123456789',players:[{id:7,name:'N'}],cars:[{id:'neva'}],results:[]}
assert((await call(null,sync)).error)
key=(await call('owner',{op:'key'})).key
assert.deepEqual((await call(null,sync)).items,[])
await call('owner',{op:'staff',user:'guest',role:'mod',name:'Mod'})
const grant={op:'grant',job:sync.job,num:3,target:7,action:'Cash',value:42,id:'RUB',reason:'test',token:crypto.randomUUID()}
assert((await call('guest',grant)).error)
assert((await call('owner',{...grant,value:1000001})).error)
assert((await call('owner',grant)).history[0].status==='wait')
assert((await call('owner',grant)).error)
assert.equal((await call(null,sync)).items.length,1)
assert.equal((await call(null,{...sync,results:[{id:grant.token,ok:true}]})).items.length,0)
assert((await call('owner',{})).history.some(e=>e.status==='ok'&&e.op==='Cash'))
console.log('OK')
