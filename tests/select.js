const {start,advance,choices}=require('../src/engine/core')
function run(s,m){
 if(s.dead)return [0,0,0,0]
 if(s.i===8)return [1,1,1,+s.fuse]
 let out=choices(s).map(r=>{let v=advance(s,r,false,m),jam=v.dead&&s.fuse;return {safe:!v.dead,jam,v:run(jam?advance(s,r,true,m):v,m)}})
 let g=out.find(x=>x.safe)||out[0]
 return [Math.max(...out.map(x=>x.v[0])),(out[0].v[1]+out[1].v[1])/2,g.v[2],Math.max(...out.map(x=>x.v[3]))]
}
for(let m of ['splice','replay','off']){
 let t=[0,0,0,0],pool=[]
 for(let k=0;k<6561;k++){
 let map=k.toString(3).padStart(8,'0'),v=run(start(map),m);
 t=t.map((x,i)=>x+v[i])
 if(v[0]&&!v[2]&&!v[3]&&v[1]>=.01&&v[1]<.6&&map.startsWith('201'))pool.push([map,...v])
 }
 console.log(m,t,pool.length,pool.slice(0,10))
}
