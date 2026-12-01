import { translate, localize } from './i18n.js';
const language=new URLSearchParams(location.search).get('lang')==='fr'?'fr':'en';
const tr=value=>translate(value,language);
const localizePage=()=>localize(document.body,language);
window.beloteI18n={tr,localizePage};
document.documentElement.lang=language;
const $=id=>document.getElementById(id);
$('languageSelect').value=language;
$('modeLanguage').value=language;
$('modeLanguage').onchange=()=>{$('languageSelect').value=$('modeLanguage').value;$('languageSelect').onchange();};
$('languageSelect').onchange=()=>{
  const next=$('languageSelect').value;
  if(window.parent!==window) window.parent.postMessage({type:'belote:language',language:next},location.origin);
  else {const url=new URL(location.href);url.searchParams.set('lang',next);location.href=url.href;}
};
const api=`${window.GAMEZ_API_ORIGIN||location.origin}/api/rooms`;
const key='gamez:belote';
const modal=$('modeDialog');
let session,room,version=0,busy=false,timer,createIdentity;
const invite=new URLSearchParams(location.search).get('room')||'';
const suitCodes={'♠':'S','♥':'H','♦':'D','♣':'C'};
const suits=Object.keys(suitCodes);
const text=(tag,value,className='')=>{const el=document.createElement(tag);el.textContent=value;el.className=className;return el;};
function button(label,fn){const b=text('button',label);b.type='button';b.disabled=busy;b.onclick=fn;return b;}
function card(c){const el=document.createElement('div');el.className=`card ${c.suit===room?.belote?.trump?'trump':''}`;const img=new Image();img.src=`cards/${suitCodes[c.suit]}-${c.rank}.svg`;img.className='card-art';img.alt='';img.draggable=false;el.append(img);return el;}
async function request(body,active=session){
  const url=new URL(api),headers={};if(active)headers['x-player-token']=active.token;
  if(body)headers['content-type']='application/json';else url.search=new URLSearchParams({code:active.code,playerId:active.playerId});
  let response;try{response=await fetch(url,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)});}catch{throw new Error('Room server unavailable. Check your connection and retry.');}
  const data=await response.json();
  if(data.room&&active&&active===session&&data.version>=version){room=data.room;version=data.version;render();}
  if(!response.ok)throw new Error(data.error||'Room request failed.');return data;
}
function status(message){const bar=$('onlineBar');let el=$('connectionStatus');if(!el){el=text('small','','online-status');el.id='connectionStatus';bar.append(el);}el.textContent=tr(message);}
async function poll(active){
  if(session!==active)return;
  try{await request(null,active);status('');}catch(e){if(session===active)status(`${e.message} Reconnecting…`);}
  finally{if(session===active)timer=setTimeout(()=>poll(active),800);}
}
async function enter(intent){
  if(busy)return;
  const name=$('playerName').value.trim(),code=$('joinCode').value.trim().toUpperCase();
  if(!name){$('entryError').textContent=tr('Enter your name.');return;}
  if(intent==='join'&&!/^[A-Z2-9]{6}$/.test(code)){$('entryError').textContent=tr('Enter a six-character room code.');return;}
  busy=true;$('createRoom').disabled=$('joinRoom').disabled=true;$('entryError').textContent=tr('Connecting…');
  try{
    if(intent==='create'&&!createIdentity)createIdentity={playerId:crypto.randomUUID(),requestId:crypto.randomUUID()};
    const identity=intent==='create'?createIdentity:{playerId:crypto.randomUUID()};
    const data=await request({intent,game:'belote',name,code,...identity},undefined);
    session={code:data.room.code,playerId:identity.playerId,token:data.token};
    sessionStorage.setItem(key,JSON.stringify(session));room=data.room;version=data.version;modal.close();render();poll(session);
  }catch(e){$('entryError').textContent=tr(e.message);}finally{busy=false;$('createRoom').disabled=$('joinRoom').disabled=false;if(room)render();}
}
async function move(action,payload={}){
  if(busy)return;busy=true;render();
  try{await request({intent:'action',code:session.code,playerId:session.playerId,version,action,payload});}
  catch(e){status(e.message);}finally{busy=false;render();}
}
async function leave(){
  if(room.phase==='lobby'){await move('leave_lobby');if(room.players.some(p=>p.id===session.playerId))return;}
  clearTimeout(timer);sessionStorage.removeItem(key);session=null;location.reload();
}
function render(){try{renderTable();}finally{localizePage();}}
function renderTable(){
  if(!room)return;modal.close();$('onlineBar').hidden=false;
  const me=room.players.findIndex(p=>p.id===session.playerId),host=room.hostId===session.playerId,t=room.belote;
  document.body.classList.toggle('online-lobby',room.phase==='lobby');
  const bar=$('onlineBar');bar.replaceChildren(text('b',`ROOM ${room.code}`),text('small',`Seat ${me+1} · Team ${me%2===0?'Nous':'Eux'}`));
  bar.append(button('Copy invite',async()=>{const parentUrl=new URL('../../games/belote/',location.href);parentUrl.searchParams.set('room',room.code);parentUrl.searchParams.set('lang',language);try{await navigator.clipboard.writeText(parentUrl.href);status('Invite link copied.');}catch{status(`Share code ${room.code}`);}}),button(room.phase==='lobby'?'Leave room':'Disconnect',leave));
  const panel=$('actionPanel');panel.replaceChildren();$('trick').replaceChildren();$('hand').replaceChildren();
  for(let offset=1;offset<4;offset++){
    const seat=(me+offset)%4,el=document.querySelector(`.seat-${['','left','top','right'][offset]}`),p=room.players[seat];
    el.querySelector('b').textContent=p?.bot?tr(p.name):p?.name||tr('Open seat');el.querySelector('b').dataset.playerName='';el.querySelector('small').textContent=offset===2?'Your partner':'Opponent';el.querySelector('.avatar').textContent=(p?.name||'?')[0];
    el.classList.toggle('active',Boolean(t&&t.turn===seat));el.querySelector('.card-count').title=t?`${t.counts[seat]} cards`:p?'Joined':'Bot fills at start';
  }
  $('yourRole').textContent=`Team ${me%2===0?'Nous':'Eux'}`;
  if(room.phase==='lobby'){
    $('turnIndicator').textContent='PRIVATE ONLINE TABLE';$('contractText').textContent='Partners sit opposite: seats 1 + 3, seats 2 + 4.';
    $('trick').append(text('p',`${room.players.length}/4 players joined. Share the room code; bots fill open seats.`, 'lobby-message'));
    if(host)panel.append(button('Start match',()=>move('start')));else panel.append(text('p','Waiting for the host to start…'));return;
  }
  if(!t)return;
  $('usScore').textContent=t.scores[0];$('themScore').textContent=t.scores[1];$('roundNo').textContent=t.round;
  $('usTricks').textContent=t.tricks[0];$('themTricks').textContent=t.tricks[1];$('trumpBadge').textContent=t.trump||'—';
  $('contractText').textContent=t.trump?`${room.players[t.taker].name} took ${t.trump}`:'Choose trump';
  $('turnIndicator').textContent=t.phase==='round'||t.phase==='finished'?'ROUND COMPLETE':t.phase==='trick'?'RESOLVING TRICK':t.turn===me?'YOUR TURN':`${room.players[t.turn].name.toUpperCase()}'S TURN`;
  t.trick.forEach(p=>{const el=card(p.card);el.classList.add('played-card',`p${(p.player-me+4)%4}`);$('trick').append(el);});
  [...t.hand].sort((a,b)=>suits.indexOf(a.suit)-suits.indexOf(b.suit)||['7','8','9','J','Q','K','10','A'].indexOf(a.rank)-['7','8','9','J','Q','K','10','A'].indexOf(b.rank)).forEach(c=>{
    const b=button('',()=>move('belote_play',{cardId:c.id}));b.className=card(c).className;b.append(card(c).firstChild);b.setAttribute('aria-label',`${c.rank} ${c.suit}`);b.disabled=busy||!t.legal.includes(c.id);if(!t.legal.includes(c.id))b.classList.add('invalid');$('hand').append(b);
  });
  if(t.phase==='bid'&&t.turn===me){
    const turned=card(t.turned);turned.classList.add('bid-card');panel.append(turned,text('span',t.bidRound===1?'Take the turned suit?':'Choose another suit'));
    (t.bidRound===1?[t.turned.suit]:suits.filter(s=>s!==t.turned.suit)).forEach(s=>panel.append(button(`Take ${s}`,()=>move('belote_bid',{suit:s}))));panel.append(button('Pass',()=>move('belote_bid',{suit:null})));
  }else if(t.phase==='round'||t.phase==='finished'){
    panel.append(text('p',t.phase==='finished'?`Team ${room.winningTeam===0?'Nous':'Eux'} wins! ${t.message}`:t.message));
    if(host)panel.append(button(t.phase==='finished'?'Play again':'Next deal',()=>move(t.phase==='finished'?'rematch':'next_round')));else panel.append(text('small','Waiting for the host…'));
  }else panel.append(text('p',t.message));
}
$('soloBtn').onclick=()=>{modal.close();$('soundBtn').hidden=false;const s=document.createElement('script');s.src='game.js';document.body.append(s);};
$('onlineBtn').onclick=()=>{$('roomEntry').hidden=false;$('onlineBtn').hidden=true;};
$('createRoom').onclick=()=>enter('create');$('joinRoom').onclick=()=>enter('join');
$('rulesBtn').onclick=()=>$('rulesDialog').showModal();document.querySelector('#rulesDialog .close').onclick=()=>$('rulesDialog').close();
$('soundBtn').hidden=true;
document.querySelector('.rule-note').textContent='Partners sit opposite each other. The first team to 501 wins.';
localizePage();
modal.addEventListener('cancel',e=>e.preventDefault());modal.showModal();
if(invite){$('roomEntry').hidden=false;$('onlineBtn').hidden=true;$('joinCode').value=invite;}
try{const saved=JSON.parse(sessionStorage.getItem(key));if(saved?.token&&saved?.playerId&&saved?.code&&(!invite||invite===saved.code)){session=saved;modal.close();$('onlineBar').hidden=false;status('Reconnecting…');$('onlineBar').append(button('Back to modes',()=>{clearTimeout(timer);session=null;sessionStorage.removeItem(key);location.reload();}));poll(session);}}catch{}
