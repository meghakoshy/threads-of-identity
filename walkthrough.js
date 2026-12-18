/* Original, local-canvas museum walkthrough. No dependencies or network requests. */
const WALK={left:60,right:1860,top:70,bottom:930,north:370,south:580,cell:360,door:104,radius:13,center:475};
const walkRooms=data.map((d,i)=>{let col=i%5,north=i<5,x=WALK.left+col*WALK.cell,y=north?WALK.top:WALK.south,doorX=x+WALK.cell/2,artX=north?doorX:x+69;return {d,id:d.id,col,north,x,y,w:WALK.cell,h:north?WALK.north-WALK.top:WALK.bottom-WALK.south,doorX,artX,artY:y+2,spot:{x:artX,y:y+(north?120:118)},palette:atmospheres[i]}});
const walkSave={x:240,y:266,visited:new Set(),facing:'up'};
let walkState=null;
const Wclamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const Wlerp=(a,b,t)=>a+(b-a)*t;
const Wdist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function walkRoomAt(x,y){if(x<=WALK.left||x>=WALK.right||y<=WALK.top||y>=WALK.bottom||y>=WALK.north&&y<=WALK.south)return null;let col=Wclamp(Math.floor((x-WALK.left)/WALK.cell),0,4);return walkRooms[col+(y>WALK.south?5:0)]}
function walkable(x,y){const r=WALK.radius,W=WALK;if(x<W.left+r||x>W.right-r||y<W.top+r||y>W.bottom-r)return false;
 for(let i=1;i<5;i++){if(Math.abs(x-(W.left+i*W.cell))<r&&(y<W.north+r||y>W.south-r))return false}
 if(Math.abs(y-W.north)<r||Math.abs(y-W.south)<r){let c=Wclamp(Math.floor((x-W.left)/W.cell),0,4),doorX=W.left+(c+.5)*W.cell;if(Math.abs(x-doorX)>W.door/2-r)return false}
 return true}
function walkTarget(x,y){let room=walkRoomAt(x,y),r=WALK.radius+6;if(room)return {x:Wclamp(x,room.x+r,room.x+room.w-r),y:Wclamp(y,room.y+r,room.y+room.h-r)};return {x:Wclamp(x,WALK.left+r,WALK.right-r),y:Wclamp(y,WALK.north+r,WALK.south-r)}}
function walkPath(from,to){to=walkTarget(to.x,to.y);const start=walkRoomAt(from.x,from.y),dest=walkRoomAt(to.x,to.y),points=[];
 if(start?.id===dest?.id)return [to];
 if(start){points.push({x:start.doorX,y:start.north?WALK.north-35:WALK.south+35},{x:start.doorX,y:WALK.center})}
 if(dest){points.push({x:dest.doorX,y:WALK.center},{x:dest.doorX,y:dest.north?WALK.north-35:WALK.south+35})}
 points.push(to);return points}
function stepPlayer(p,dx,dy){const parts=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/5));for(let i=0;i<parts;i++){if(walkable(p.x+dx/parts,p.y))p.x+=dx/parts;if(walkable(p.x,p.y+dy/parts))p.y+=dy/parts}}
function walkCanvasSetup(canvas){const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas unavailable');return ctx}
function blendHex(a,b,t){const aa=a.slice(1),bb=b.slice(1);return '#'+[0,2,4].map(j=>Math.round(Wlerp(parseInt(aa.slice(j,j+2),16),parseInt(bb.slice(j,j+2),16),t)).toString(16).padStart(2,'0')).join('')}
function walkProject(s,x,y,z=0){let q=s.scale;return {x:s.w*.5+(x-s.cam.x+(y-s.cam.y)*.13)*q,y:s.h*.51+((y-s.cam.y)*.72-z)*q}}
function walkUnproject(s,x,y){let dy=(y-s.h*.51)/(.72*s.scale);return {x:s.cam.x+(x-s.w*.5)/s.scale-dy*.13,y:s.cam.y+dy}}
function poly(ctx,pts,fill,stroke,width=1){if(!pts.length)return;ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(ctx,a,b,color,width=1){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function worldRect(s,x,y,w,h,color,stroke){let q=(a,b)=>walkProject(s,a,b);poly(s.ctx,[q(x,y),q(x+w,y),q(x+w,y+h),q(x,y+h)],color,stroke,s.scale*.8)}
function roomFloor(s,r){let c=s.ctx,p=r.palette,base=blendHex(p.floor,'#e9dfc8',.66);worldRect(s,r.x,r.y,r.w,r.h,base,'#ad9f83');c.save();let q=(x,y)=>walkProject(s,x,y);poly(c,[q(r.x,r.y),q(r.x+r.w,r.y),q(r.x+r.w,r.y+r.h),q(r.x,r.y+r.h)]);c.clip();
 for(let x=r.x;x<r.x+r.w;x+=42)line(c,q(x,r.y),q(x,r.y+r.h),blendHex(base,'#7e6b51',.25),.65*s.scale);
 for(let y=r.y;y<r.y+r.h;y+=44)line(c,q(r.x,y),q(r.x+r.w,y),blendHex(base,'#7e6b51',.18),.65*s.scale);
 worldRect(s,r.x+28,r.y+24,r.w-56,r.h-48,'#ffffff05',blendHex(p.floor,'#ede3d0',.35));c.restore()
}
function wallX(s,x1,x2,y,h,col,depth=9){let p=(x,y,z)=>walkProject(s,x,y,z);const side=blendHex(col,'#111d17',.30),top=blendHex(col,'#f4e7d0',.35);
 poly(s.ctx,[p(x1,y+depth,0),p(x2,y+depth,0),p(x2,y+depth,h),p(x1,y+depth,h)],side,'#2c362a80',.7);
 poly(s.ctx,[p(x1,y,0),p(x2,y,0),p(x2,y,h),p(x1,y,h)],col,'#272e2450',.7);
 poly(s.ctx,[p(x1,y,h),p(x2,y,h),p(x2,y+depth,h),p(x1,y+depth,h)],top,'#f2e1c040',.6)
}
function wallY(s,x,y1,y2,h,col,depth=8){let p=(x,y,z)=>walkProject(s,x,y,z);const front=blendHex(col,'#1c2a21',.17),top=blendHex(col,'#f8e4c7',.42);
 poly(s.ctx,[p(x+depth,y1,0),p(x+depth,y2,0),p(x+depth,y2,h),p(x+depth,y1,h)],front,'#232d2355',.7);
 poly(s.ctx,[p(x,y1,h),p(x,y2,h),p(x+depth,y2,h),p(x+depth,y1,h)],top,'#e5d4a350',.6)
}
function walkLabel(s,x,y,text,small=false){let c=s.ctx,p=walkProject(s,x,y),q=s.scale;c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#253d32';c.font=(small?'600 ':'600 ')+Math.max(9,(small?10:14)*q)+'px Arial';c.fillText(text,p.x,p.y);c.restore()}
function drawArt(s,r){let c=s.ctx,q=s.scale,wallY=r.artY,frameW=r.north?190:105,frameH=r.north?96:65,p=walkProject(s,r.artX,wallY,r.north?119:94),x=p.x-frameW*q/2,y=p.y,w=frameW*q,h=frameH*q;let rounded=(rx,ry,rw,rh)=>{c.beginPath();c.rect(rx,ry,rw,rh);c.fill()};
 if(x+w<-20||x>s.w+20||y+h<-20||y>s.h+20)return;let glow=c.createRadialGradient(p.x,p.y+h*.5,2,p.x,p.y+h*.5,w*.95);glow.addColorStop(0,'#fff1be77');glow.addColorStop(1,'#fff1be00');c.fillStyle=glow;c.fillRect(p.x-w,p.y-h*.4,w*2,h*2);
 c.fillStyle='#0c1b1890';rounded(x+4*q,y+6*q,w,h);c.fillStyle=r.palette.frame;rounded(x,y,w,h);c.fillStyle='#d7c9b4';rounded(x+4*q,y+4*q,w-8*q,h-8*q);c.fillStyle='#1b2722';rounded(x+8*q,y+8*q,w-16*q,h-16*q);
 let im=s.images[r.id];if(im&&im.complete&&im.naturalWidth){let iw=im.naturalWidth,ih=im.naturalHeight,ratio=Math.min((w-18*q)/iw,(h-18*q)/ih);c.drawImage(im,x+w/2-iw*ratio/2,y+h/2-ih*ratio/2,iw*ratio,ih*ratio)}else{c.fillStyle='#c9bba7';c.font=Math.max(8,9*q)+'px Arial';c.textAlign='center';c.fillText('Artwork',x+w/2,y+h/2)}
 c.fillStyle='#f6eddb';c.fillRect(x+w*.08,y+h+4*q,w*.84,14*q);c.fillStyle='#5b5143';c.textAlign='center';c.textBaseline='middle';c.font='600 '+Math.max(6,8.2*q)+'px Arial';c.fillText(r.d.artist,x+w*.5,y+h+11*q,w*.76);
 s.artHits.push({r,x,y,w,h})
}
function drawVisitor(s){let c=s.ctx,p=walkProject(s,s.player.x,s.player.y),q=s.scale,phase=s.stride,move=s.moving,step=move?Math.sin(phase)*4:0;let bob=move?Math.abs(Math.sin(phase))*1.6:0;c.save();c.translate(p.x,p.y);c.scale(q,q);
 c.fillStyle='#263a2b55';c.beginPath();c.ellipse(0,1,14,6,0,0,Math.PI*2);c.fill();c.strokeStyle='#d0aa65';c.lineWidth=1.5;c.beginPath();c.ellipse(0,1,17,8,0,0,Math.PI*2);c.stroke();
 c.lineCap='round';c.strokeStyle='#494235';c.lineWidth=5;line(c,{x:-4,y:-17-bob},{x:-6-step*.7,y:-3},'#343a35',4.5);line(c,{x:4,y:-17-bob},{x:6+step*.7,y:-3},'#343a35',4.5);
 line(c,{x:-6-step*.7,y:-3},{x:-8-step*.7,y:-1},'#222622',4);line(c,{x:6+step*.7,y:-3},{x:8+step*.7,y:-1},'#222622',4);
 c.fillStyle='#f0d2a6';c.beginPath();c.ellipse(0,-25-bob,8,13,0,0,Math.PI*2);c.fill();
 line(c,{x:-7,y:-31-bob},{x:-11-step*.65,y:-19-bob},'#416a56',5);line(c,{x:7,y:-31-bob},{x:11+step*.65,y:-19-bob},'#416a56',5);
 c.fillStyle='#3a6953';c.beginPath();c.roundRect(-8,-36-bob,16,22,5);c.fill();
 c.fillStyle='#213d31';c.beginPath();c.roundRect(-5,-31-bob,10,13,2.5);c.fill();c.strokeStyle='#b6bc96';c.lineWidth=1;c.stroke();
 c.fillStyle='#c88e63';c.beginPath();c.arc(0,-40-bob,7.6,0,Math.PI*2);c.fill();c.fillStyle='#49372d';c.beginPath();c.ellipse(0,-44-bob,7.8,5,0,0,Math.PI*2);c.fill();
 if(s.facing==='down'){c.fillStyle='#332b25';c.beginPath();c.arc(-2.5,-39-bob,.8,0,Math.PI*2);c.arc(2.5,-39-bob,.8,0,Math.PI*2);c.fill()}
 if(s.facing==='left'||s.facing==='right'){c.fillStyle='#8f5239';c.beginPath();c.arc(s.facing==='left'?-6.5:6.5,-39-bob,1.2,0,Math.PI*2);c.fill()}
 c.restore()
}
function renderWalk(s){let c=s.ctx,q=s.scale; c.setTransform(s.dpr,0,0,s.dpr,0,0);c.clearRect(0,0,s.w,s.h);
 let bg=c.createRadialGradient(s.w*.5,s.h*.35,10,s.w*.5,s.h*.5,Math.max(s.w,s.h)*.8);bg.addColorStop(0,'#42564a');bg.addColorStop(1,'#142a23');c.fillStyle=bg;c.fillRect(0,0,s.w,s.h);
 // Ground shadow and connected floors.
 let p=(x,y,z)=>walkProject(s,x,y,z);poly(c,[p(WALK.left-7,WALK.top+18),p(WALK.right+14,WALK.top+18),p(WALK.right+14,WALK.bottom+22),p(WALK.left-7,WALK.bottom+22)],'#091e17a0');
 worldRect(s,WALK.left,WALK.north,WALK.right-WALK.left,WALK.south-WALK.north,'#e3d4b6','#b4a280');
 for(let x=WALK.left;x<WALK.right;x+=45){line(c,p(x,WALK.north),p(x,WALK.south),'#b4a78a90',.8*q)}
 for(let y=WALK.north+35;y<WALK.south;y+=35)line(c,p(WALK.left,y),p(WALK.right,y),'#b4a78a75',.8*q);
 worldRect(s,WALK.left+12,WALK.center-24,WALK.right-WALK.left-24,48,'#b38e5b35','#a38b60');
 walkRooms.forEach(r=>roomFloor(s,r));
 // Doorways connect each gallery to the main hall.
 for(const r of walkRooms){let y=r.north?WALK.north:WALK.south;worldRect(s,r.doorX-WALK.door/2,y-10,WALK.door,20,'#a88b5b','#d2bd93')}
 // A quiet dashed path is drawn only while click-to-walk is active.
 if(s.route.length){let points=[s.player,...s.route].map(t=>p(t.x,t.y));c.save();c.setLineDash([5*q,6*q]);c.strokeStyle='#9a723e';c.lineWidth=2.8*q;c.beginPath();c.moveTo(points[0].x,points[0].y);points.slice(1).forEach(t=>c.lineTo(t.x,t.y));c.stroke();c.setLineDash([]);let end=points[points.length-1];c.beginPath();c.arc(end.x,end.y,7*q,0,Math.PI*2);c.stroke();c.restore()}
 s.artHits=[];
 // Rear walls and artworks; cutaway partitions keep the walker visible.
 for(const r of walkRooms.slice(0,5)){wallX(s,r.x,r.x+r.w,r.y,139,r.palette.wall);drawArt(s,r)}
 for(let i=0;i<=5;i++)wallY(s,WALK.left+i*WALK.cell,WALK.top,WALK.north,34,'#8c937c');
 for(const r of walkRooms.slice(0,5)){wallX(s,r.x,r.doorX-WALK.door/2,WALK.north,28,'#969a80');wallX(s,r.doorX+WALK.door/2,r.x+r.w,WALK.north,28,'#969a80')}
 for(const r of walkRooms.slice(5)){wallX(s,r.x,r.doorX-WALK.door/2,WALK.south,111,r.palette.wall);wallX(s,r.doorX+WALK.door/2,r.x+r.w,WALK.south,45,r.palette.wall);drawArt(s,r)}
 for(let i=0;i<=5;i++)wallY(s,WALK.left+i*WALK.cell,WALK.south,WALK.bottom,34,'#8c937c');
 for(const r of walkRooms.slice(5))wallX(s,r.x,r.x+r.w,WALK.bottom,25,'#92957b');
 // Room names appear on the floor, in addition to accessible HTML navigation.
 for(const r of walkRooms){let y=r.north?r.y+r.h-68:r.y+r.h-57;walkLabel(s,r.doorX,y,r.d.region);let active=walkRoomAt(s.player.x,s.player.y)?.id===r.id;if(active){let a=p(r.spot.x,r.spot.y);c.save();c.strokeStyle='#a67a3c';c.lineWidth=1.5*q;c.setLineDash([3*q,3*q]);c.beginPath();c.ellipse(a.x,a.y,16*q,9*q,0,0,Math.PI*2);c.stroke();c.restore()}}
 for(let x=WALK.left+180;x<WALK.right;x+=720)walkLabel(s,x,WALK.center-33,'MAIN GALLERY',true);
 drawVisitor(s)
}
function updateWalkUI(s){let r=walkRoomAt(s.player.x,s.player.y),id=r?.id||0,near=!!(r&&Wdist(s.player,r.spot)<100);
 if(id!==s.lastRoom){s.lastRoom=id;if(r)walkSave.visited.add(id);s.location.textContent=r?r.d.region:'Main gallery';s.heading.textContent=r?r.d.title:'Explore the museum';s.detail.textContent=r?r.d.artist:'Choose a gallery, or walk to a doorway.';s.counter.textContent=walkSave.visited.size+' / 10 visited';s.buttons.forEach(b=>{const bid=+b.dataset.room;b.classList.toggle('active',bid===id);b.classList.toggle('visited',walkSave.visited.has(bid));if(bid===id)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')})}
 if(near!==s.near||id!==s.promptRoom){s.near=!!near;s.promptRoom=id;s.prompt.hidden=!r;if(r){s.promptTitle.textContent=near?r.d.work:'Approach the artwork';s.promptDetail.textContent=near?'Press E or choose an action.':'Follow the ring on the gallery floor.';s.inspect.hidden=!near;s.enter.hidden=!near;s.approach.hidden=!!near;s.inspect.dataset.zoom=G[id].image;s.inspect.dataset.caption=G[id].caption;s.enter.href=link(r.d)}}
 let mapX=(s.player.x-WALK.left)/(WALK.right-WALK.left)*100,mapY=(s.player.y-WALK.top)/(WALK.bottom-WALK.top)*100;s.dot.style.left=Wclamp(mapX,0,100)+'%';s.dot.style.top=Wclamp(mapY,0,100)+'%';
}
function cameraTarget(s){const marginX=Math.max(0,Math.min((WALK.right-WALK.left)/2-15,s.w/(2*s.scale)-78)),topMargin=Math.max(0,(s.h*.51-139*s.scale-25)/(.72*s.scale)),bottomMargin=Math.max(0,(s.h*.49-26)/(.72*s.scale));let minY=WALK.top+topMargin,maxY=WALK.bottom-bottomMargin;if(minY>maxY){minY=maxY=(minY+maxY)/2}return {x:Wclamp(s.player.x,WALK.left+marginX,WALK.right-marginX),y:Wclamp(s.player.y,minY,maxY)}}
function resizeWalk(s){let rect=s.canvas.getBoundingClientRect();s.w=Math.max(1,rect.width);s.h=Math.max(1,rect.height);s.dpr=Math.min(2,window.devicePixelRatio||1);s.canvas.width=Math.round(s.w*s.dpr);s.canvas.height=Math.round(s.h*s.dpr);s.scale=Wclamp(Math.min(s.w/970,s.h/530),.68,1.35)*s.zoom}
const walkKeys={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
function autoWalk(s,to){s.route=walkPath(s.player,to);s.keys.clear()}
function walkTick(s,t){if(walkState!==s||!s.canvas.isConnected)return;let dt=Math.min(.055,Math.max(0,(t-(s.lastTime||t))/1000));s.lastTime=t;let dx=0,dy=0;
 if(!viewer.open){for(const k of s.keys){const v=walkKeys[k];if(v){dx+=v[0];dy+=v[1]}}
 if(dx||dy){s.route=[];let len=Math.hypot(dx,dy);dx=dx/len;dy=dy/len}
 else if(s.route.length){let target=s.route[0],x=target.x-s.player.x,y=target.y-s.player.y,len=Math.hypot(x,y);if(len<5){s.route.shift()}else{let step=Math.min(1,len/(212*Math.max(dt,.001)));dx=x/len*step;dy=y/len*step}}
 }
 s.moving=!!(dx||dy);if(s.moving){s.facing=Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';stepPlayer(s.player,dx*212*dt,dy*212*dt);s.stride+=dt*13}
 walkSave.x=s.player.x;walkSave.y=s.player.y;walkSave.facing=s.facing;let f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-dt*7);let goal=cameraTarget(s);s.cam.x=Wlerp(s.cam.x,goal.x,f);s.cam.y=Wlerp(s.cam.y,goal.y,f);
 renderWalk(s);updateWalkUI(s);s.frame=requestAnimationFrame(t2=>walkTick(s,t2))
}
function leaveMuseumWalk(){document.body.classList.remove('walking-museum');if(!walkState)return;let s=walkState;cancelAnimationFrame(s.frame);s.controller.abort();s.resizeObserver?.disconnect();walkState=null;document.body.classList.remove('walking-museum')}
function mountMuseumWalk(){leaveMuseumWalk();document.body.classList.add('walking-museum');
 app.innerHTML=`<section class="walk-page"><div class="walk-toolbar"><div><p class="eyebrow">Walkable museum</p><h1>Explore the galleries</h1></div><div class="walk-toolbar-actions"><a href="#journey">← Atlas</a><a href="#collection">Exhibition list ↗</a></div></div>
 <div class="walk-layout"><div class="walk-game"><canvas id="museum-canvas" tabindex="0" aria-label="Interactive museum floor. Use arrow keys or W A S D to walk, and E near an artwork to open its exhibition. Select a room from the museum map for automatic navigation."></canvas><div class="walk-hud"><span class="walk-pin"></span><span id="walk-location">Main gallery</span></div><div class="walk-zoom"><button id="walk-minus" aria-label="Zoom out">−</button><button id="walk-plus" aria-label="Zoom in">+</button></div><div class="walk-prompt" id="walk-prompt" hidden><div><strong id="walk-prompt-title"></strong><p id="walk-prompt-detail"></p></div><div class="walk-prompt-buttons"><button id="walk-approach">Walk to artwork →</button><button id="walk-inspect" hidden>Inspect artwork</button><a id="walk-enter" hidden>Read exhibition ↗</a></div></div><div class="walk-dpad" aria-label="Movement controls"><button data-move="arrowup" aria-label="Walk up">↑</button><div><button data-move="arrowleft" aria-label="Walk left">←</button><button data-move="arrowdown" aria-label="Walk down">↓</button><button data-move="arrowright" aria-label="Walk right">→</button></div></div></div>
 <aside class="walk-sidebar"><div class="walk-guide"><p class="eyebrow">You are here</p><h2 id="walk-heading">Explore the museum</h2><p id="walk-detail">Choose a gallery, or walk to a doorway.</p><div class="walk-key-help"><span><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd></span><span>Walk · or WASD</span></div><div class="walk-key-help"><kbd>E</kbd><span>Enter an exhibition near its artwork</span></div><p class="walk-mouse-help">Click the floor to walk there, or choose a room below.</p></div>
 <div class="walk-directory"><div class="walk-directory-title"><h3>Museum map</h3><p id="walk-counter">0 / 10 visited</p></div><div class="walk-minimap"><div class="walk-minimap-row">${walkRooms.slice(0,5).map(r=>`<button type="button" data-room="${r.id}" title="${esc(r.d.region)}" aria-label="Walk to ${esc(r.d.region)}">${num(r.id)}</button>`).join('')}</div><div class="walk-minimap-hall">Main gallery</div><div class="walk-minimap-row">${walkRooms.slice(5).map(r=>`<button type="button" data-room="${r.id}" title="${esc(r.d.region)}" aria-label="Walk to ${esc(r.d.region)}">${num(r.id)}</button>`).join('')}</div><span id="walk-map-dot" aria-hidden="true"></span></div>
 <div class="walk-room-list">${walkRooms.map(r=>`<button type="button" data-room="${r.id}"><span>${num(r.id)}</span><strong>${esc(r.d.region)}</strong><i>→</i></button>`).join('')}</div></div><button id="walk-reset" class="walk-reset">Return to entrance</button></aside></div></section>`;
 const canvas=document.querySelector('#museum-canvas');let ctx;try{ctx=walkCanvasSetup(canvas)}catch{app.innerHTML='<section class="section"><h1>Walkthrough unavailable</h1><p>Your browser does not support Canvas. You can still explore every exhibition.</p><a class="button primary" href="#collection">Browse exhibitions →</a></section>';return}
 const s={canvas,ctx,w:1,h:1,dpr:1,zoom:1,player:{x:walkSave.x,y:walkSave.y},cam:{x:walkSave.x,y:walkSave.y},facing:walkSave.facing,stride:0,moving:false,route:[],keys:new Set(),images:{},controller:new AbortController(),lastRoom:-1,near:false,promptRoom:-1,frame:0,artHits:[],location:document.querySelector('#walk-location'),heading:document.querySelector('#walk-heading'),detail:document.querySelector('#walk-detail'),counter:document.querySelector('#walk-counter'),buttons:[...document.querySelectorAll('[data-room]')],dot:document.querySelector('#walk-map-dot'),prompt:document.querySelector('#walk-prompt'),promptTitle:document.querySelector('#walk-prompt-title'),promptDetail:document.querySelector('#walk-prompt-detail'),enter:document.querySelector('#walk-enter'),inspect:document.querySelector('#walk-inspect'),approach:document.querySelector('#walk-approach')};walkState=s;
 for(const r of walkRooms){const im=new Image();im.src=G[r.id].image;s.images[r.id]=im}
 const on=(target,name,fn,opts={})=>target.addEventListener(name,fn,{...opts,signal:s.controller.signal});
 on(window,'keydown',e=>{if(viewer.open||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input,textarea,select'))return;let key=e.key.toLowerCase();if(walkKeys[key]){e.preventDefault();s.keys.add(key);s.route=[]}else if(key==='e'||key==='enter'&&!e.target?.closest?.('a,button')){let r=walkRoomAt(s.player.x,s.player.y);if(r&&Wdist(s.player,r.spot)<100){e.preventDefault();location.hash=link(r.d)}}});
 on(window,'keyup',e=>s.keys.delete(e.key.toLowerCase()));on(window,'blur',()=>s.keys.clear());on(document,'visibilitychange',()=>{s.keys.clear();s.lastTime=0});on(viewer,'close',()=>{s.keys.clear();canvas.focus({preventScroll:true})});
 on(canvas,'pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,hit=s.artHits.find(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h);autoWalk(s,hit?hit.r.spot:walkUnproject(s,x,y));canvas.focus({preventScroll:true})});
 s.buttons.forEach(b=>on(b,'click',()=>{autoWalk(s,walkRooms[+b.dataset.room-1].spot);canvas.focus({preventScroll:true})}));
 on(s.approach,'click',()=>{let r=walkRoomAt(s.player.x,s.player.y);if(r)autoWalk(s,r.spot);canvas.focus({preventScroll:true})});
 on(s.inspect,'click',()=>s.keys.clear());on(document.querySelector('#walk-reset'),'click',()=>{autoWalk(s,{x:240,y:266});canvas.focus({preventScroll:true})});
 on(document.querySelector('#walk-plus'),'click',()=>{s.zoom=Wclamp(s.zoom+.15,.65,1.65);resizeWalk(s)});on(document.querySelector('#walk-minus'),'click',()=>{s.zoom=Wclamp(s.zoom-.15,.65,1.65);resizeWalk(s)});
 document.querySelectorAll('[data-move]').forEach(b=>{on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);s.route=[];s.keys.add(b.dataset.move);b.classList.add('pressed')});['pointerup','pointercancel','lostpointercapture'].forEach(n=>on(b,n,()=>{s.keys.delete(b.dataset.move);b.classList.remove('pressed')}));on(b,'click',e=>{if(e.detail===0){const v=walkKeys[b.dataset.move];stepPlayer(s.player,v[0]*24,v[1]*24)}})});
 on(window,'resize',()=>resizeWalk(s));if('ResizeObserver'in window){s.resizeObserver=new ResizeObserver(()=>resizeWalk(s));s.resizeObserver.observe(canvas)}resizeWalk(s);s.cam=cameraTarget(s);updateWalkUI(s);renderWalk(s);canvas.focus({preventScroll:true});s.frame=requestAnimationFrame(t=>walkTick(s,t))
}
