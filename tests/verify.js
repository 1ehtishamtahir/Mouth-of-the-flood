const {start,advance,choices,countPaths,nextChart}=require('../src/engine/core')
const assert=require('node:assert/strict')
let seed=5921,rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
let old='20120120'
for(let i=0;i<300;i++){
 let {map,n,level}=nextChart(old,[0,1,4][i%3],rand);old=map
 assert(n>0&&n===countPaths(start(map)))
 assert([n<10,n>=10&&n<28,n>=28][i%3])
}
console.log('300 seeded adaptive selections passed, 100 per band')
let s=advance(start('20120120'),0)
assert.deepEqual(advance(s,1).attack,[0,1])
assert(!advance(s,2).attack)
assert(!advance(s,1,true).dead)
assert.throws(()=>advance(s,0))
console.log('first echo, alternative, jammer and rejection passed')
