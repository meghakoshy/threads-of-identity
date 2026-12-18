/* Dependency-free route and collision regression tests: node tests/routes.test.cjs */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),context=vm.createContext({});
context.window=context;
for(const f of ['data.js','gallery.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context);
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
vm.runInContext(app.slice(0,app.indexOf('function roomVars')).replace("app=document.querySelector('#main')","app={}"),context);
vm.runInContext(fs.readFileSync(path.join(root,'walkthrough.js'),'utf8'),context);
const result=vm.runInContext(`(()=>{
 const starts=[{x:240,y:475},{x:240,y:266},...walkRooms.map(r=>r.spot)];let passed=0;
 for(const from of starts)for(const dest of walkRooms.map(r=>r.spot)){
  let p={...from};for(const t of walkPath(p,dest)){
   let n=0;while(Wdist(p,t)>4&&n++<1800){let dx=t.x-p.x,dy=t.y-p.y,len=Math.hypot(dx,dy);stepPlayer(p,dx/len*Math.min(4,len),dy/len*Math.min(4,len));if(!walkable(p.x,p.y))return {error:'collision',from,dest,p}}
   if(n>=1800)return {error:'stuck',from,dest,p,target:t}
  }
  if(Wdist(p,dest)>5)return {error:'unreached',from,dest,p};passed++;
 }
 return {passed}
})()`,context);
assert.equal(result.passed,120,JSON.stringify(result));console.log('Passed 120 museum routes without collisions or missed destinations.');
