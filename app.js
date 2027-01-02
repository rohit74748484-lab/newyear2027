
const $=i=>document.getElementById(i),c=$('c'),x=c.getContext('2d'),view=$('boardViewport');
const MAPS={
 b:[['Clock Tower',450,390],['Peak',450,520],['Factory',330,640],['Mill',680,330],['Hangar',520,640],['Pochinok',300,380],['Bimasakti',260,500],['Observatory',190,640],['Shipyard',190,250],['Graveyard',330,230],['Katulistiwa',500,240],['Mars Electric',620,760],['Cape Town',740,520],['Rim Nam',640,440],['Sentosa',800,760]],
 k:[['Refinery',450,190],['Command Post',450,430],['The Sub',240,300],['Santa Catarina',650,330],['Council Hall',420,600],['Mammoth',240,520],['Stone Ridge',650,560],['Bullseye',260,720],['Shrines',640,740],['The Maze',460,750],['Bayfront',760,220],['Old Hampton',210,170]],p:[],s:[],n:[],g:[]};
const baseState=key=>({items:[],bg:null,stages:[{name:'Stage 1',items:[]}],stage:0,layers:['Main','Drop Plan','Rotation','Team Setup','Notes'],hiddenLayers:[]});
const S={};Object.keys(MAPS).forEach(k=>{S[k]=baseState(k);try{const d=JSON.parse(localStorage.getItem('nsg-'+k));if(d){if(d.items)S[k]=d;else if(d.i)S[k].stages[0].items=d.i;}}catch(e){}});
let m='b',tool='select',current=null,drag=null,pan=null,zoom=1,tx=0,ty=0,playTimer=null,pointers=new Map(),pinch=null;
const tools={select:'Select',pen:'Pencil',arrow:'Arrow',path:'Path',line:'Line',circle:'Circle',rect:'Rectangle',text:'Text',player:'Player',enemy:'Marker',label:'Callout',erase:'Eraser',pan:'Pan'};
Object.entries(tools).forEach(([k,v])=>{const b=document.createElement('button');b.textContent=v;b.dataset.tool=k;b.setAttribute('aria-pressed',k==='select');$('tools').append(b)});
const state=()=>S[m],stage=()=>state().stages[state().stage],items=()=>stage().items,layer=()=>$('layer').value;
function snapshot(){return JSON.stringify({items:items(),bg:state().bg,stages:state().stages,stage:state().stage,layers:state().layers,hiddenLayers:state().hiddenLayers})}
const undoStack={},redoStack={};Object.keys(MAPS).forEach(k=>{undoStack[k]=[];redoStack[k]=[]});
function record(){undoStack[m].push(snapshot());if(undoStack[m].length>60)undoStack[m].shift();redoStack[m]=[]}
function restore(str){try{const d=JSON.parse(str);const s=state();s.stages=d.stages||[{name:'Stage 1',items:d.items||[]}];s.stage=Math.min(d.stage||0,s.stages.length-1);s.bg=d.bg||null;s.layers=d.layers||s.layers;s.hiddenLayers=d.hiddenLayers||[];render()}catch(e){}}
function currentItems(){return items().filter(o=>!state().hiddenLayers.includes(o.layer||'Main'))}
function drawGrid(){x.fillStyle='#071522';x.fillRect(0,0,900,900);x.strokeStyle='#ffffff18';x.lineWidth=2;for(let i=100;i<900;i+=100){x.beginPath();x.moveTo(i,0);x.lineTo(i,900);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(900,i);x.stroke()}}
function render(){const s=state();x.clearRect(0,0,900,900);drawGrid();if(s.bg){const im=new Image();im.onload=()=>{x.clearRect(0,0,900,900);x.drawImage(im,0,0,900,900);drawItems()};im.src=s.bg}else{if(m==='b'||m==='k'){x.beginPath();x.ellipse(450,450,400,390,0,0,Math.PI*2);x.fillStyle=m==='k'?'#8a6940':'#2f6b3f';x.fill();x.strokeStyle='#d8e9c455';x.lineWidth=5;x.stroke()}else if(m!=='g'){x.fillStyle='#18384a';x.fillRect(25,25,850,850);x.strokeStyle='#b8d4e455';x.lineWidth=4;x.strokeRect(25,25,850,850)}drawGrid();drawMapLabels()}drawItems();updateStageLabel()}
function drawMapLabels(){(MAPS[m]||[]).forEach(([n,a,b])=>{x.beginPath();x.arc(a,b,7,0,Math.PI*2);x.fillStyle='#f4f8ff';x.fill();x.font='bold 20px sans-serif';x.textAlign='center';x.lineWidth=4;x.strokeStyle='#071522';x.strokeText(n,a,b-18);x.fillStyle='#fff';x.fillText(n,a,b-18)})}
function drawItems(){for(const o of currentItems()){const p=o.p||[[0,0]],a=p[0],b=p[p.length-1]||a;x.save();x.strokeStyle=o.color||'#18d6ff';x.fillStyle=o.color||'#18d6ff';x.lineWidth=7;x.lineCap='round';x.lineJoin='round';
 if(o.t==='pen'||o.t==='path'){x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.stroke();if(o.t==='path'&&p.length>1)arrowHead(a,b,o.color)}
 else if(o.t==='line'||o.t==='arrow'){x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();if(o.t==='arrow')arrowHead(a,b,o.color)}
 else if(o.t==='circle'){x.beginPath();x.arc(a[0],a[1],Math.max(4,Math.hypot(b[0]-a[0],b[1]-a[1])),0,Math.PI*2);x.stroke()}
 else if(o.t==='rect'){x.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 else if(o.t==='text'||o.t==='label'){x.font='bold 28px sans-serif';x.textAlign='center';x.lineWidth=5;x.strokeStyle='#06111d';x.strokeText(o.text||'Note',a[0],a[1]);x.fillStyle=o.color||'#fff';x.fillText(o.text||'Note',a[0],a[1])}
 else if(o.t==='player'||o.t==='enemy'){x.beginPath();x.arc(a[0],a[1],27,0,Math.PI*2);x.fillStyle=o.color||(o.t==='player'?'#ff9d14':'#e84a5f');x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke();x.font='bold 22px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#071522';x.fillText(o.text||(o.t==='player'?'P':'!'),a[0],a[1])}
 x.restore()}}
function arrowHead(a,b,color){const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);x.beginPath();x.moveTo(b[0],b[1]);x.lineTo(b[0]-24*Math.cos(ang-.55),b[1]-24*Math.sin(ang-.55));x.moveTo(b[0],b[1]);x.lineTo(b[0]-24*Math.cos(ang+.55),b[1]-24*Math.sin(ang+.55));x.strokeStyle=color||'#18d6ff';x.lineWidth=7;x.stroke()}
function setView(){c.style.transform=`translate(${tx}px,${ty}px) scale(${zoom})`;$('zoomLabel').textContent=Math.round(zoom*100)+'%'}
function fit(){zoom=Math.min(view.clientWidth/900,view.clientHeight/900);tx=(view.clientWidth-900*zoom)/2;ty=(view.clientHeight-900*zoom)/2;setView()}
function zoomAt(next,cx=view.clientWidth/2,cy=view.clientHeight/2){const old=zoom;next=Math.max(.45,Math.min(3.5,next));const px=(cx-tx)/old,py=(cy-ty)/old;zoom=next;tx=cx-px*zoom;ty=cy-py*zoom;setView()}
function pos(e){const r=view.getBoundingClientRect();return[(e.clientX-r.left-tx)/zoom*900/view.clientWidth,(e.clientY-r.top-ty)/zoom*900/view.clientHeight]}
function near(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])<42}
function nearest(p){const a=items();for(let i=a.length-1;i>=0;i--)if(a[i].p?.some(q=>near(q,p)))return a[i];return null}
function updateStageLabel(){$('stageLabel').textContent=`Stage ${state().stage+1} / ${state().stages.length}`}
function switchStage(n){const s=state();s.stage=Math.max(0,Math.min(s.stages.length-1,n));$('playStages').textContent='▶ Play';if(playTimer){clearInterval(playTimer);playTimer=null}render()}
function changeMap(){m=$('mp').value;const ls=state().layers;$('layer').innerHTML='';ls.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;$('layer').append(o)});if(!ls.includes('Main'))$('layer').value=ls[0];render();undoStack[m]=undoStack[m]||[];redoStack[m]=redoStack[m]||[]}
$('mp').onchange=()=>{changeMap();fit()};
$('tools').onclick=e=>{const b=e.target.closest('button[data-tool]');if(!b)return;tool=b.dataset.tool;document.querySelectorAll('#tools button').forEach(q=>q.setAttribute('aria-pressed',q===b));c.classList.toggle('active',tool!=='select'&&tool!=='pan')};
$('addLayer').onclick=()=>{const name=prompt('Overlay ka naam?');if(!name)return;const s=state();if(!s.layers.includes(name)){s.layers.push(name);const o=document.createElement('option');o.value=name;o.textContent=name;$('layer').append(o);$('layer').value=name;render()}};
c.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);if(pointers.size===2){const a=[...pointers.values()];pinch={dist:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),zoom};pan={pinch:true};return}const p=pos(e);if(tool==='pan'||e.button===1){pan={x:e.clientX,y:e.clientY,tx,ty};return}if(tool==='select'){drag=nearest(p);if(drag){record();drag.offset=drag.p.map(q=>[q[0]-p[0],q[1]-p[1]])}return}if(tool==='erase'){record();const o=nearest(p);if(o)state().stages[state().stage].items=items().filter(v=>v!==o);render();return}record();const obj={t:tool,p:[p],color:$('col').value,layer:layer()};if(tool==='text'||tool==='label'){obj.text=$('txt').value.trim()||'Callout';if(tool==='label')obj.t='label'}if(tool==='player'||tool==='enemy'){obj.text=tool==='player'?'P'+(items().filter(v=>v.t==='player').length+1):'!'}if(['pen','path','line','arrow','circle','rect'].includes(tool)){obj.p=[p,p]}items().push(obj);current=obj;render()});
c.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&pointers.size>=2){const a=[...pointers.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);zoomAt(pinch.zoom*d/pinch.dist);return}if(pan&&!pan.pinch){tx=pan.tx+e.clientX-pan.x;ty=pan.ty+e.clientY-pan.y;setView();return}const p=pos(e);if(drag){drag.p=drag.p.map((q,i)=>[p[0]+drag.offset[i][0],p[1]+drag.offset[i][1]]);render()}else if(current){if(current.t==='pen'||current.t==='path')current.p.push(p);else current.p[1]=p;render()}});
function endPointer(e){pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;if(pointers.size===0){current=null;drag=null;pan=null}}
c.addEventListener('pointerup',endPointer);c.addEventListener('pointercancel',endPointer);
view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();zoomAt(zoom*(e.deltaY<0?1.12:.89),e.clientX-r.left,e.clientY-r.top)},{passive:false});
$('zoomIn').onclick=()=>zoomAt(zoom*1.2);$('zoomOut').onclick=()=>zoomAt(zoom/1.2);$('fit').onclick=fit;
$('undo').onclick=()=>{if(undoStack[m].length){redoStack[m].push(snapshot());restore(undoStack[m].pop())}};$('redo').onclick=()=>{if(redoStack[m].length){undoStack[m].push(snapshot());restore(redoStack[m].pop())}};
$('clear').onclick=()=>{record();state().stages[state().stage].items=items().filter(o=>(o.layer||'Main')!==layer());render()};
$('save').onclick=()=>{try{localStorage.setItem('nsg-'+m,JSON.stringify(state()));$('msg').textContent='Saved on this device/browser. Dusre phone par lane ke liye PNG export karo.'}catch(e){$('msg').textContent='Browser storage full. Map image chhoti karke dobara try karo.'}};
$('map').onchange=e=>{const f=e.target.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{record();state().bg=reader.result;render();$('msg').textContent='Custom map loaded. Save plan dabao.'};reader.readAsDataURL(f)};
$('export').onclick=()=>{const a=document.createElement('a');a.download=`NSG-${m}-stage-${state().stage+1}.png`;a.href=c.toDataURL('image/png');a.click()};
$('prevStage').onclick=()=>switchStage(state().stage-1);$('nextStage').onclick=()=>switchStage(state().stage+1);
$('addStage').onclick=()=>{record();const s=state(),copy=JSON.parse(JSON.stringify(items()));s.stages.splice(s.stage+1,0,{name:'Stage '+(s.stages.length+1),items:copy});s.stage++;render()};
$('playStages').onclick=()=>{if(playTimer){clearInterval(playTimer);playTimer=null;$('playStages').textContent='▶ Play';return}if(state().stages.length<2)return;playTimer=setInterval(()=>{const s=state();if(s.stage>=s.stages.length-1){clearInterval(playTimer);playTimer=null;$('playStages').textContent='▶ Play';return}s.stage++;render()},1100);$('playStages').textContent='Ⅱ Pause'};
$('layer').onchange=()=>{$('toggleLayer').textContent=state().hiddenLayers.includes(layer())?'Show overlay':'Hide overlay';render()};
$('toggleLayer').onclick=()=>{const s=state(),v=layer();s.hiddenLayers=s.hiddenLayers.includes(v)?s.hiddenLayers.filter(q=>q!==v):[...s.hiddenLayers,v];$('toggleLayer').textContent=s.hiddenLayers.includes(v)?'Show overlay':'Hide overlay';render()};
$('exportData').onclick=()=>{const blob=new Blob([JSON.stringify(state())],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`NSG-${m}-strategy.json`;a.click();URL.revokeObjectURL(url)};
$('importBoard').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.stages))throw Error('bad file');record();S[m]=d;S[m].stage=Math.min(S[m].stage||0,S[m].stages.length-1);changeMap();render();$('msg').textContent='Strategy backup imported.'}catch(_){$('msg').textContent='Invalid NSG strategy backup.'}};r.readAsText(f)};
// restore a previously saved board format and initialize controls
changeMap();fit();render();
const calc=()=>{const h=+$('hp').value,d=+$('dm').value,r=+$('rt').value;if(h>0&&d>0&&r>0){const n=Math.ceil(h/d);$('out').textContent=n+' goli lagengi, lagbhag '+((n-1)/r).toFixed(2)+' second (saari hit hon to).'}};['hp','dm','rt'].forEach(i=>$(i).oninput=calc);calc();
let st=0,iv;$('sw').onclick=()=>{if(st){clearInterval(iv);st=0;$('sw').textContent='Start'}else{st=Date.now();$('sw').textContent='Stop';iv=setInterval(()=>$('tm').textContent=((Date.now()-st)/1000).toFixed(2)+' s',50)}};
const days=d=>Math.ceil((new Date(d)-new Date())/864e5),say=(n,d)=>n+': '+(days(d)>0?days(d)+' din baaki':'date aa chuki hai');$('left').textContent=say('Ranchi','2027-01-23T00:00')+'. '+say('Patna','2027-01-31T00:00')+'.';
try{$('notes').value=localStorage.getItem('n')||''}catch(e){}
$('notes').oninput=e=>{try{localStorage.setItem('n',e.target.value)}catch(_){}};
paint();
const taskBoxes=[...document.querySelectorAll('[data-task]')];
function updateAcademy(){let done=0;taskBoxes.forEach(b=>{try{b.checked=localStorage.getItem('nsg-task-'+b.dataset.task)==='1'}catch(e){}if(b.checked)done++});const out=document.getElementById('academyProgress');if(out)out.textContent='Progress: '+done+'/6';}
taskBoxes.forEach(b=>b.addEventListener('change',()=>{try{localStorage.setItem('nsg-task-'+b.dataset.task,b.checked?'1':'0')}catch(e){}updateAcademy()}));
const review=document.getElementById('reviewNote');if(review){try{review.value=localStorage.getItem('nsg-review')||''}catch(e){}review.addEventListener('input',()=>{try{localStorage.setItem('nsg-review',review.value)}catch(e){}})}
updateAcademy();
let tot=0,mc=0;const show=()=>$('pts').textContent='Total: '+tot+' points ('+mc+' match)';
$('add').onclick=()=>{const r=+$('rk').value,k=+$('kl').value;if(r>=1&&k>=0){tot+=([12,9,8,7,6,5,4,3,2,1][r-1]||0)+k;mc++;show()}};$('rs').onclick=()=>{tot=mc=0;show()};



(()=>{const main=document.querySelector('main'),hs=[...main.querySelectorAll(':scope>h2')];
const F=[['study','Study','Guides, map strategy, notes',[0,3]],['board','Strategy board','Maps aur drawing tools',[1]],['knowledge','Game knowledge','Heal, wall, damage',[2]],['tournament','Tournament','Taiyari, points, qualifier',[4,5]],['scrims','Scrims','NSG updates',[6]],['academy','Esports Academy','Roles, comms, fights, drills, glossary',[7]]];
const groups=hs.map(h=>{const g=document.createElement('section');let n=h.nextSibling;h.before(g);g.append(h);while(n&&n.nodeName!=='H2'&&n.nodeName!=='SCRIPT'){const nx=n.nextSibling;g.append(n);n=nx}return g});
const home=document.createElement('div');home.id='folders';const back=document.createElement('button');back.id='back';back.textContent='← Saare folders';
for(const[id,name,info]of F){const b=document.createElement('button');b.textContent=name;const s=document.createElement('small');s.textContent=info;b.append(s);b.onclick=()=>location.hash=id;home.append(b)}
main.querySelector('nav').remove();main.querySelector('header').after(home,back);
const go=()=>{const f=F.find(f=>f[0]===location.hash.slice(1));home.hidden=!!f;back.hidden=!f;main.querySelector('header').hidden=!!f;groups.forEach((g,i)=>g.hidden=!f||!f[3].includes(i));if(f&&f[0]==='board')setTimeout(()=>fit(),40);scrollTo(0,0)};
back.onclick=()=>location.hash='home';addEventListener('hashchange',go);go()})();
