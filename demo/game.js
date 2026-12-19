import { CorridorRenderer } from './renderer.js';
import { AmbientAudio } from './audio.js';
import { createState, getWorld, interact, restoreState, CLUES } from './story.js';
import { stage } from './staging.js';

const sceneFor = state => stage(getWorld(state), state.flags);

const $ = id => document.getElementById(id);
const SAVE_KEY = '100-etazhey-story-v1';
const SETTINGS_KEY = '100-etazhey-settings-v1';
const canvas = $('scene');
const audio = new AmbientAudio();
let renderer;
try { renderer = new CorridorRenderer(canvas); } catch { $('fatal').hidden = false; }
let state = createState();
let world = sceneFor(state);
let player = { ...world.spawn };
let mode = 'menu', beforeJournal = 'play', pending = false;
let sessionStarted = false;
let target = null, dialogData = null, dialogPage = 0, afterDialog = null;
let clock = 0, lastTime = 0, lastDraw = 0, stepDistance = 0, moving = false;
let enemy = null, enemyClock = 0, dangerCooldown = 0;
let toastTimer;
const keys = new Set();
const pointers = new Map();
const stick = { x: 0, y: 0, pointer: null, cx: 0, cy: 0 };
let touchSneak = false;
const touchDevice = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle('touch', touchDevice);
if (touchDevice) $('menu-controls').textContent = 'Слева — движение · справа — обзор · кнопка «Действие»';
const settings = { sound: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, sensitivity: 5 };
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
  if (saved && typeof saved.sound === 'boolean') settings.sound = saved.sound;
  if (saved && typeof saved.calm === 'boolean') settings.calm = saved.calm;
  if (saved && Number.isFinite(saved.sensitivity)) settings.sensitivity = Math.max(1, Math.min(10, saved.sensitivity));
} catch { /* Storage is optional. */ }
$('sound').checked = settings.sound;
$('calm').checked = settings.calm;
$('sensitivity').value = settings.sensitivity;
audio.setMuted(!settings.sound);

function readSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    const recovered = restoreState(raw?.state);
    if (!recovered) return null;
    return { state: recovered, player: raw.player };
  } catch { return null; }
}
function save() {
  if (!sessionStarted) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ state, player })); } catch { /* Play continues without storage. */ }
}
function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* Optional. */ }
}
function wall(x, y, map = world.map) {
  return map[Math.floor(y)]?.[Math.floor(x)] !== '.';
}
function canStand(x, y) {
  const r = .18;
  return !wall(x-r,y-r) && !wall(x+r,y-r) && !wall(x-r,y+r) && !wall(x+r,y+r);
}
function clearInput() {
  keys.clear(); pointers.clear(); stick.x = stick.y = 0; stick.pointer = null;
  $('stick').style.transform = '';
  moving = false;
}
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3600);
}
function resetEnemy() {
  enemy = null; enemyClock = 0; dangerCooldown = 7;
}
function updateHUD() {
  $('scene-title').textContent = world.title;
  $('scene-subtitle').textContent = world.subtitle;
  $('objective').textContent = world.objective;
  $('clue-count').textContent = state.clues.length;
  $('inventory').replaceChildren(...world.inventory.map(text => {
    const span = document.createElement('span'); span.textContent = text; return span;
  }));
}
function showOnly(id) {
  for (const name of ['menu', 'pause', 'journal', 'dialog', 'ending']) $(name).hidden = name !== id;
}
function start(resume = false) {
  sessionStarted = true;
  clearInput(); pending = false;
  const stored = resume ? readSave() : null;
  state = stored?.state || createState(); world = sceneFor(state); player = { ...world.spawn };
  const pos = stored?.player;
  if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.angle) && canStand(pos.x,pos.y)) {
    player = { x: pos.x, y: pos.y, angle: pos.angle % (Math.PI*2) };
  }
  resetEnemy(); audio.start(); audio.setScene(world.theme); audio.setMuted(!settings.sound);
  showOnly(null); $('hud').hidden = false; mode = 'play'; updateHUD(); save();
  if (state.completed) showEnding();
  else toast(touchDevice ? 'Слева — ходить. Проведи справа, чтобы осмотреться.' : 'WASD — ходить. Зажми мышь для обзора. E — осмотреть предмет.');
}
function openPause() {
  if (mode !== 'play' || pending) return;
  clearInput(); mode = 'pause'; showOnly('pause'); audio.suspend(); save(); $('resume').focus();
}
function resumePlay() {
  clearInput(); showOnly(null); mode = 'play'; audio.resume();
}
function mainMenu() {
  save(); clearInput(); mode = 'menu'; showOnly('menu'); $('hud').hidden = true;
  $('continue').hidden = !readSave(); audio.suspend();
}
function openJournal() {
  if (!['play','ending'].includes(mode) || pending) return;
  beforeJournal = mode; clearInput(); mode = 'journal'; showOnly('journal');
  const list = $('journal-list'); list.replaceChildren();
  const found = CLUES.filter(clue => state.clues.includes(clue.id));
  if (!found.length) {
    const p = document.createElement('p'); p.className = 'journal-empty';
    p.textContent = 'Пока ничего необычного. Осматривай знакомые вещи — иногда память начинается с мелочи.'; list.append(p);
  }
  found.forEach((clue, i) => {
    const entry = document.createElement('article'); entry.className = 'journal-entry';
    const number = document.createElement('span'); number.textContent = 'НАБЛЮДЕНИЕ ' + String(i+1).padStart(2,'0');
    const title = document.createElement('h3'); title.textContent = clue.title;
    const copy = document.createElement('p'); copy.textContent = clue.text;
    entry.append(number,title,copy); list.append(entry);
  });
  $('journal-close').focus();
}
function closeJournal() {
  showOnly(beforeJournal === 'ending' ? 'ending' : null); mode = beforeJournal;
}
function openDialog(data, done) {
  clearInput(); mode = 'dialog'; dialogData = data; dialogPage = 0; afterDialog = done;
  showOnly('dialog'); $('dialog-eyebrow').textContent = data.eyebrow || 'НАБЛЮДЕНИЕ';
  $('dialog-title').textContent = data.title; renderDialog(); $('dialog-next').focus();
}
function renderDialog() {
  $('dialog-text').textContent = dialogData.pages[dialogPage];
  $('dialog-page').textContent = dialogData.pages.length > 1 ? `${dialogPage+1} / ${dialogData.pages.length}` : 'ЗАПИСЬ СОХРАНЕНА В ПАМЯТИ';
  $('dialog-next').textContent = dialogPage < dialogData.pages.length-1 ? 'Дальше' : 'Вернуться';
}
function advanceDialog() {
  if (mode !== 'dialog') return;
  if (++dialogPage < dialogData.pages.length) { renderDialog(); return; }
  const done = afterDialog; afterDialog = null; dialogData = null; showOnly(null); mode = 'play';
  if (done) done();
}
function commitResult(result) {
  const previous = state;
  state = result.state; world = sceneFor(state);
  if (result.transition || previous.scene !== state.scene) { player = { ...world.spawn }; resetEnemy(); audio.setScene(world.theme); }
  if (state.scene === 'hotel' && state.flags.power && !previous.flags.power) { resetEnemy(); toast('Лифт отозвался. Теперь шаги слышны отчётливее. Shift — идти тише.'); }
  if (state.clues.length > previous.clues.length) toast('Новое наблюдение в журнале');
  updateHUD(); save(); pending = false;
  if (result.ending || state.completed) showEnding();
}
function finishAction(result) {
  if (result.transition) {
    pending = true; clearInput(); $('shade').classList.add('dark');
    setTimeout(() => { commitResult(result); setTimeout(() => $('shade').classList.remove('dark'),180); },420);
  } else commitResult(result);
}
function action() {
  if (mode !== 'play' || pending) return;
  target = nearestTarget();
  if (!target) { toast('Подойди к предмету и посмотри на него.'); return; }
  const result = interact(state, target.id);
  if (!result?.state) return;
  audio.cue(result.cue || 'interact');
  if (state.scene === 'morning' && result.state.scene === 'hotel') {
    world = { ...world, objects:[...world.objects,{id:'apparition',type:'entity',x:target.x-.51,y:target.y,active:true,interactive:false}] };
  }
  if (result.dialog?.pages?.length) openDialog(result.dialog,() => finishAction(result));
  else finishAction(result);
}
function showEnding() {
  mode = 'ending'; clearInput(); $('hud').hidden = true; showOnly('ending');
  $('ending-clues').textContent = `НАЙДЕНО НАБЛЮДЕНИЙ: ${state.clues.length} / ${CLUES.length}`;
  $('ending-journal').focus();
}
function lineOfSight(a,b) {
  const distance = Math.hypot(a.x-b.x,a.y-b.y);
  for(let n=.08;n<distance;n+=.08) if(wall(a.x+(b.x-a.x)*n/distance,a.y+(b.y-a.y)*n/distance)) return false;
  return true;
}
function nearestTarget() {
  let best = null, score = Infinity;
  for(const object of world.objects) {
    if (!object.interactive || object.active === false) continue;
    const d = Math.hypot(object.x-player.x,object.y-player.y);
    let a = Math.atan2(object.y-player.y,object.x-player.x)-player.angle;
    a = Math.atan2(Math.sin(a),Math.cos(a));
    if (d > 1.65 || (Math.abs(a) > .8 && d > .45) || !lineOfSight(player,object)) continue;
    const rank = d + Math.abs(a)*.5;
    if (rank < score) { best = object; score = rank; }
  }
  return best;
}
function route(a,b) {
  const sx=Math.floor(a.x),sy=Math.floor(a.y),tx=Math.floor(b.x),ty=Math.floor(b.y);
  const q=[[sx,sy]], parent=new Map([[`${sx},${sy}`,null]]);
  for(let i=0;i<q.length;i++) {
    const [x,y]=q[i];
    if(x===tx&&y===ty) {
      const path=[]; let node=[x,y];
      while(node){path.unshift({x:node[0]+.5,y:node[1]+.5});node=parent.get(node.join(','));}
      return path.slice(1);
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx=x+dx,ny=y+dy,id=`${nx},${ny}`;
      if(!wall(nx+.5,ny+.5)&&!parent.has(id)){parent.set(id,[x,y]);q.push([nx,ny]);}
    }
  }
  return [];
}
function updateEnemy(dt,sneaking) {
  if (state.scene !== 'hotel' || !state.flags.power) return;
  dangerCooldown = Math.max(0,dangerCooldown-dt);
  if(dangerCooldown>0) return;
  if(!enemy) {
    let far = null, farDistance = 0;
    world.map.forEach((row,y)=>[...row].forEach((cell,x)=>{
      const d=Math.hypot(player.x-x-.5,player.y-y-.5);
      if(cell==='.'&&d>farDistance&&route(player,{x:x+.5,y:y+.5}).length){far={x:x+.5,y:y+.5};farDistance=d;}
    }));
    if(!far) return;
    enemy={...far,path:[],heard:0}; audio.cue('knock');
  }
  const dist=Math.hypot(enemy.x-player.x,enemy.y-player.y);
  if(moving&&!sneaking&&dist<9) enemy.heard=3.5;
  enemy.heard=Math.max(0,enemy.heard-dt); enemyClock-=dt;
  if(enemyClock<=0){enemyClock=.8;enemy.path=enemy.heard>0?route(enemy,player):[];}
  if(enemy.heard>0&&enemy.path.length) {
    const next=enemy.path[0], dx=next.x-enemy.x,dy=next.y-enemy.y,len=Math.hypot(dx,dy),step=Math.min(len,.72*dt);
    if(len>.001){enemy.x+=dx/len*step;enemy.y+=dy/len*step;}
    if(len<.08)enemy.path.shift();
  }
  if(dist<.53&&lineOfSight(enemy,player)) {
    pending=true;clearInput();$('shade').classList.add('dark');audio.cue('outage');
    setTimeout(()=>{player={...world.spawn};resetEnemy();pending=false;save();$('shade').classList.remove('dark');toast('Ты снова у лифта. Всё найденное осталось с тобой. Иди тише.');},750);
  }
}
function update(dt) {
  if(mode!=='play'||pending){moving=false;return;}
  const sneaking=keys.has('ShiftLeft')||keys.has('ShiftRight')||touchSneak;
  const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-stick.y;
  const sideways=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stick.x;
  player.angle+=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*dt*1.8;
  player.angle=Math.atan2(Math.sin(player.angle),Math.cos(player.angle));
  const length=Math.max(1,Math.hypot(forward,sideways)),speed=(sneaking?.88:1.9)*dt;
  const dx=(Math.cos(player.angle)*forward-Math.sin(player.angle)*sideways)/length*speed;
  const dy=(Math.sin(player.angle)*forward+Math.cos(player.angle)*sideways)/length*speed;
  const oldX=player.x,oldY=player.y;
  if(canStand(player.x+dx,player.y))player.x+=dx;
  if(canStand(player.x,player.y+dy))player.y+=dy;
  const traveled=Math.hypot(player.x-oldX,player.y-oldY);moving=traveled>.0002;
  stepDistance+=traveled;
  if(stepDistance>(sneaking?.95:.64)){stepDistance=0;if(!sneaking)audio.step();}
  updateEnemy(dt,sneaking);
  target=nearestTarget(); $('interact').hidden=!target;
  if(target)$('target-label').textContent=target.label;
  $('touch-act').style.opacity=target?'1':'.45';
}
function frame(time) {
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(time-lastTime)/1000||0); lastTime=time;
  if(!document.hidden){clock+=dt; update(dt);}
  if(!renderer||document.hidden||time-lastDraw<33)return;
  lastDraw=time;
  let renderWorld=world, renderPlayer=player;
  if(mode==='menu') {
    renderWorld={map:['#################','#...............#','#...............#','####.#####.######','#...............#','#...............#','#################'],objects:[{id:'mdoor',type:'door',x:15.976,y:2.5,yaw:Math.PI,variant:'017'},{id:'mlamp',type:'lamp',x:10.5,y:1.5,shadow:[.38,.38]},{id:'mmark',type:'sigil',x:12.5,y:2.976,yaw:-Math.PI/2,base:1.17}],theme:'hotel'};
    renderPlayer={x:2.5,y:2.45,angle:settings.calm?-.04:-.04+Math.sin(clock*.08)*.035};
  }
  let flicker=1;
  if(!settings.calm && ['hotel','landing'].includes(renderWorld.theme)) {
    const phase=clock%17;
    flicker=phase>14&&phase<15?1-Math.sin((phase-14)*Math.PI)*.38:1;
  }
  const objects=enemy&&state.scene==='hotel'&&mode!=='menu'?[...renderWorld.objects,{id:'listener',type:'entity',x:enemy.x,y:enemy.y,active:true}]:renderWorld.objects;
  renderer.render({map:renderWorld.map,player:renderPlayer,objects,theme:renderWorld.theme,time:clock,flicker,reducedMotion:settings.calm,moving:mode==='play'&&moving});
}

$('start').onclick=()=>start(false);
$('continue').onclick=()=>start(true);
$('restart').onclick=()=>start(false);
$('pause-button').onclick=openPause;
$('resume').onclick=resumePlay;
$('back-menu').onclick=mainMenu;
$('journal-button').onclick=openJournal;
$('ending-journal').onclick=openJournal;
$('journal-close').onclick=closeJournal;
$('dialog-next').onclick=advanceDialog;
$('interact').onclick=action;
$('touch-act').onclick=action;
$('touch-sneak').onclick=()=>{touchSneak=!touchSneak;$('touch-sneak').setAttribute('aria-pressed',String(touchSneak));};
$('sound').onchange=event=>{settings.sound=event.target.checked;audio.setMuted(!settings.sound);saveSettings();};
$('calm').onchange=event=>{settings.calm=event.target.checked;saveSettings();};
$('sensitivity').oninput=event=>{settings.sensitivity=Number(event.target.value);saveSettings();};
$('continue').hidden=!readSave();

document.addEventListener('keydown',event=>{
  if(event.target instanceof HTMLInputElement)return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code))event.preventDefault();
  if(event.repeat){if(mode==='play')keys.add(event.code);return;}
  if(mode==='dialog'&&['KeyE','Enter','Space'].includes(event.code)){event.preventDefault();advanceDialog();return;}
  if(event.code==='Escape'){
    if(mode==='play')openPause();else if(mode==='pause')resumePlay();else if(mode==='journal')closeJournal();return;
  }
  if(event.code==='KeyJ'){if(mode==='journal')closeJournal();else openJournal();return;}
  if(mode==='play') {if(event.code==='KeyE')action();else keys.add(event.code);}
});
document.addEventListener('keyup',event=>keys.delete(event.code));
canvas.addEventListener('pointerdown',event=>{
  if(mode!=='play'||pending)return;
  if(event.pointerType==='touch'&&event.clientX<innerWidth*.42)return;
  event.preventDefault();canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
});
canvas.addEventListener('pointermove',event=>{
  const pointer=pointers.get(event.pointerId);if(!pointer||mode!=='play')return;
  player.angle+=(event.clientX-pointer.x)*(.0014+settings.sensitivity*.0005);
  pointer.x=event.clientX;pointer.y=event.clientY;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,event=>pointers.delete(event.pointerId));
$('joystick').addEventListener('pointerdown',event=>{
  if(mode!=='play'||pending||stick.pointer!==null)return;
  event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
  const r=event.currentTarget.getBoundingClientRect();stick.pointer=event.pointerId;stick.cx=r.left+r.width/2;stick.cy=r.top+r.height/2;
  moveStick(event);
});
function moveStick(event){
  if(stick.pointer!==event.pointerId)return;
  const dx=event.clientX-stick.cx,dy=event.clientY-stick.cy,len=Math.max(1,Math.hypot(dx,dy)),mag=Math.min(1,len/38);
  stick.x=dx/len*mag;stick.y=dy/len*mag;$('stick').style.transform=`translate(${stick.x*31}px,${stick.y*31}px)`;
}
$('joystick').addEventListener('pointermove',moveStick);
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(name,event=>{
  if(event.pointerId===stick.pointer){stick.pointer=null;stick.x=stick.y=0;$('stick').style.transform='';}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearInput();if(mode==='play')openPause();audio.suspend();}
  else if(mode==='dialog')audio.resume();
});
window.addEventListener('blur',()=>{clearInput();if(mode==='play')openPause();});
window.addEventListener('pagehide',()=>{save();audio.suspend();});
window.addEventListener('error',()=>{if(mode==='menu')$('fatal').hidden=false;});

// Test inspection is local-only; normal and published pages expose no controls.
if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('test')){
  window.__storyTest={snapshot:()=>structuredClone({state,world,player,mode,target:target?.id,enemy}),frameCount:()=>lastDraw};
}
updateHUD();
requestAnimationFrame(frame);
