const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
let state=null,frame=0,visual=null,active=-1;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const motionAllowed=()=>!motionPreference.matches;
function mapLayer(z,cls,selected=false){return `<svg class="atlas-layer ${cls}" style="--z:${z}px" viewBox="0 0 960 ${geography.height}" aria-hidden="true">${selected?'<use class="flight-shape" href="#atlas-path-1"/>':data.map(d=>`<use href="#atlas-path-${d.id}"/>`).join('')}</svg>`}
function mountJourney(){
 const host=document.querySelector('#living-map');if(!host)return;
 host.innerHTML=`<div class="journey-sticky"><div class="journey-top"><div><span class="eyebrow">The living atlas</span><span id="journey-counter"></span></div><a href="#walk">Skip to exhibitions ↗</a></div>
 <div class="journey-scene"><div class="camera"><div class="atlas-background" aria-hidden="true"></div><div class="atlas-camera"><div class="atlas-plane" style="--map-ratio:${960/geography.height}"><div class="atlas-deck">${[0,4,8,12,16,20,24].map(z=>mapLayer(z,'map-side')).join('')}${museumMap('journey',true)}</div><div class="atlas-flight">${[26,31,36,41,46].map(z=>mapLayer(z,'flight-side',true)).join('')}${mapLayer(50,'flight-top',true)}</div></div></div>
 <div class="map-hint"><p class="eyebrow">Explore the atlas</p><h2 id="map-region"></h2><span id="map-exhibit"></span><p class="map-instruction">Scroll to lift this region, or select any region on the map.</p></div><div class="atlas-footnote">Canada · 10 regional exhibitions</div></div>
 <div class="journey-panel" id="journey-panel"></div></div>
 <div class="journey-controls"><div class="journey-control-row"><button class="direction" type="button" id="prev-step" aria-label="Previous region">←</button><div class="journey-steps" aria-label="Choose a region">${data.map((d,i)=>`<button type="button" data-step="${i}" aria-label="Travel to ${esc(d.region)}" title="${esc(d.region)}"><span>${num(d.id)}</span><i aria-hidden="true"></i></button>`).join('')}</div><button class="direction" type="button" id="next-step" aria-label="Next region">→</button></div><div class="journey-track" role="presentation"><div id="journey-progress"></div></div></div></div>`;
 const root=host.querySelector('.journey-sticky'),cam=host.querySelector('.camera'),mapSvg=host.querySelector('.atlas-top'),flight=host.querySelector('.atlas-flight'),plane=host.querySelector('.atlas-plane'),camera=host.querySelector('.atlas-camera');
 state={host,root,cam,plane,camera,mapSvg,flight,panel:host.querySelector('#journey-panel'),hint:host.querySelector('.map-hint'),regions:[...mapSvg.querySelectorAll('a')],flightUses:[...flight.querySelectorAll('use')],buttons:[...host.querySelectorAll('[data-step]')],mx:0,my:0,px:0,py:0};visual=null;active=-1;
 state.regions.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goToRegion(+a.dataset.region-1)}));
 state.buttons.forEach(b=>b.onclick=()=>goToRegion(+b.dataset.step));
 host.querySelector('#prev-step').onclick=()=>goToRegion(active-1);host.querySelector('#next-step').onclick=()=>goToRegion(active+1);
 state.buttons.forEach((b,i)=>b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();let j=clamp(i+(e.key==='ArrowRight'?1:-1),0,data.length-1);state.buttons[j].focus();goToRegion(j)}}));
 cam.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!motionAllowed())return;const r=cam.getBoundingClientRect();state.mx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);state.my=clamp((e.clientY-r.top)/r.height*2-1,-1,1);queue()});
 cam.addEventListener('pointerleave',()=>{state.mx=state.my=0;queue()});
 syncHeader();updateJourney();
}
function syncHeader(){document.documentElement.style.setProperty('--header-h',document.querySelector('.site-header').offsetHeight+'px')}
function travelDistance(){return Math.max(1,state.host.offsetHeight-state.root.offsetHeight)}
function goToRegion(i,behavior){if(!state?.host.isConnected)return;i=clamp(i,0,data.length-1);const header=document.querySelector('.site-header').offsetHeight,top=state.host.getBoundingClientRect().top+scrollY-header+travelDistance()*(i+.65)/data.length;window.scrollTo({top,behavior:behavior||(motionAllowed()?'smooth':'instant')});if(behavior==='instant'||!motionAllowed()){visual=null;requestAnimationFrame(updateJourney)}}
function pathBounds(path){let points=[...path.matchAll(/[ML]\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/g)].map(m=>[Number(m[1]),Number(m[2])]);let xs=points.map(x=>x[0]),ys=points.map(x=>x[1]);return {x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)}}
function setRegion(i){active=i;let d=data[i];state.bounds=pathBounds(geography.paths[d.id]);state.flightUses.forEach(use=>use.setAttribute('href','#atlas-path-'+d.id));
 state.regions.forEach((el,j)=>{el.classList.toggle('selected',j===i);el.classList.remove('raised')});
 state.buttons.forEach((el,j)=>el.setAttribute('aria-current',j===i?'step':'false'));
 document.querySelector('#journey-counter').textContent=`${num(d.id)} / 10 · ${d.region}`;
 document.querySelector('#map-region').textContent=d.region;
 document.querySelector('#map-exhibit').textContent=d.title;
 document.querySelector('#prev-step').disabled=i===0;document.querySelector('#next-step').disabled=i===data.length-1;
 state.panel.innerHTML=roomMarkup(d);
}
function updateJourney(){if(!state?.host.isConnected)return;
 const {host,cam,plane,camera,mapSvg,flight,panel,hint}=state,header=document.querySelector('.site-header').offsetHeight;
 const target=clamp((header-host.getBoundingClientRect().top)/travelDistance()),reduce=!motionAllowed();
 visual=visual===null||reduce?target:visual+(target-visual)*.18;
 if(Math.abs(target-visual)<.00003)visual=target;else queue();
 state.px+=(state.mx-state.px)*.13;state.py+=(state.my-state.py)*.13;if(Math.abs(state.mx-state.px)+Math.abs(state.my-state.py)>.002)queue();
 const q=Math.min(data.length-.000001,visual*data.length),i=Math.floor(q),t=q-i;
 if(i!==active)setRegion(i);
 const {x,y,width,height}=state.bounds,cx=x+width/2,cy=y+height/2;
 // Lift before zoom; return to the same map plane to make reverse scrolling seamless.
 const returnToMap=ease((t-.84)/.16),raise=ease((t-.035)/.19)*(1-returnToMap),approach=ease((t-.16)/.35)*(1-returnToMap),reveal=ease((t-.37)/.19)*(1-ease((t-.84)/.15));
 const scale=Math.exp(approach*Math.log(Math.min(14,Math.max(2.2,1.25*Math.min(960/Math.max(width,5),geography.height/Math.max(height,5))))));
 const boardWidth=plane.offsetWidth,boardHeight=plane.offsetHeight;
 const tx=(480-cx)/960*boardWidth*scale*approach,ty=(geography.height/2-cy)/geography.height*boardHeight*scale*approach;
 const tilt=41*(1-approach)+state.py*6*(1-approach),yaw=state.px*8*(1-approach),roll=-8*(1-approach)+(i%2?4:-4)*approach;
 camera.style.transform=reduce?'none':`translate3d(${tx}px,${ty}px,0) scale(${scale})`;
 plane.style.transform=reduce?'none':`rotateX(${tilt}deg) rotateY(${yaw}deg) rotateZ(${roll}deg)`;
 flight.style.transform=reduce?'none':`translate3d(0,${-raise*10}px,${raise*95}px)`;
 flight.style.opacity=reduce?'0':String(ease(t/.045)*(1-reveal)*(1-returnToMap));
 state.regions[i].classList.toggle('raised',raise>.08);
 cam.style.opacity=reduce?'0':String(1-reveal);
 hint.style.opacity=reduce?'0':String(1-ease((t-.02)/.22));
 const r=reduce?1:reveal;
 panel.style.opacity=String(r);panel.style.clipPath=reduce?'none':`inset(${(1-r)*17}% ${(1-r)*18}% round ${(1-r)*15}px)`;
 panel.style.transform=reduce?'none':`perspective(1300px) translateZ(${(r-1)*250}px) rotateY(${(1-r)*-11}deg)`;
 panel.querySelector('.gallery-room').style.setProperty('--room-arrival',String(r));
 panel.inert=r<.8;panel.style.pointerEvents=r<.8?'none':'auto';cam.style.pointerEvents=raise>.1||reduce?'none':'auto';cam.inert=raise>.1||reduce;
 document.querySelector('#journey-progress').style.width=(visual*100)+'%';
}
function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;updateJourney()})}
window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',()=>{syncHeader();queue();if(viewer.open)updateViewer()});motionPreference.addEventListener('change',()=>{visual=null;queue()});
syncHeader();render();
