const {start,advance,choices}=require('../src/engine/core')
function paths(s,p=''){
 if(s.dead)return []
 if(s.i===8)return [p]
 return choices(s).flatMap(r=>{let a=advance(s,r);return a.dead&&s.fuse?paths(advance(s,r,true),p+r+'!'):paths(a,p+r)})
}
for(let map of ['20100102','20100112','20101012','20120120','20120102','20112102','20100122','20110121']){let p=paths(start(map)); console.log(map,p.length,p.slice(0,5))}
