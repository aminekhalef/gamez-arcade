(() => {
  'use strict';
  const tr=window.beloteI18n?.tr ?? (value=>value);
  const localizePage=window.beloteI18n?.localizePage ?? (()=>{});
  const SUITS = ['♠','♥','♦','♣'];
  const NAMES = ['You','Leïla','Sami','Mehdi'];
  const RANKS = ['7','8','9','J','Q','K','10','A'];
  const plainOrder = ['7','8','9','J','Q','K','10','A'];
  const trumpOrder = ['7','8','Q','K','10','A','9','J'];
  const plainPoints = {7:0,8:0,9:0,J:2,Q:3,K:4,10:10,A:11};
  const trumpPoints = {7:0,8:0,Q:3,K:4,10:10,A:11,9:14,J:20};
  const $ = id => document.getElementById(id);
  const state = { scores:[0,0], round:1, dealer:Math.floor(Math.random()*4), hands:[], trick:[], leader:0, turn:0, trump:null, taker:null, turned:null, deck:[], tricks:[0,0], raw:[0,0], belote:[0,0], phase:'idle', bidRound:1, bidder:0, bidPasses:0, sound:true };

  const team = player => player % 2;
  const shuffle = cards => { for(let i=cards.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];} return cards; };
  const makeDeck = () => SUITS.flatMap(suit => RANKS.map(rank => ({suit,rank,id:suit+rank})));
  const strength = (card,trump) => (card.suit===trump?trumpOrder:plainOrder).indexOf(card.rank);
  const points = (card,trump) => (card.suit===trump?trumpPoints:plainPoints)[card.rank];
  const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
  function tone(freq=420,duration=.06){ if(!state.sound)return; try{const C=window.AudioContext||window.webkitAudioContext; tone.ctx??=new C(); const o=tone.ctx.createOscillator(),g=tone.ctx.createGain(); o.frequency.value=freq;g.gain.setValueAtTime(.035,tone.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,tone.ctx.currentTime+duration);o.connect(g).connect(tone.ctx.destination);o.start();o.stop(tone.ctx.currentTime+duration);}catch{}}
  function toast(msg){const el=$('toast');el.textContent=tr(msg);el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1500);}

  function cardHTML(card){
    const suit = { '♠':'S', '♥':'H', '♦':'D', '♣':'C' }[card.suit];
    return `<img class="card-art" src="cards/${suit}-${card.rank}.svg" alt="" draggable="false" decoding="async">`;
  }
  function createCard(card,playable=false){const b=document.createElement(playable?'button':'div');b.className=`card ${card.suit==='♥'||card.suit==='♦'?'red':''} ${card.suit===state.trump?'trump':''}`;b.innerHTML=cardHTML(card);b.setAttribute('aria-label',`${card.rank} of ${card.suit}`);return b;}
  function sortHand(hand){return hand.sort((a,b)=>SUITS.indexOf(a.suit)-SUITS.indexOf(b.suit)||strength(a,state.trump)-strength(b,state.trump));}
  function currentWinner(trick=state.trick){
    const led=trick[0].card.suit; let best=trick[0];
    for(const entry of trick.slice(1)){const c=entry.card,b=best.card;if(c.suit===state.trump&&b.suit!==state.trump)best=entry;else if(c.suit===b.suit&&strength(c,state.trump)>strength(b,state.trump))best=entry;else if(b.suit!==state.trump&&c.suit===led&&b.suit!==led)best=entry;}
    return best.player;
  }
  function legalCards(player){
    const hand=state.hands[player]; if(!state.trick.length)return hand;
    const led=state.trick[0].card.suit, same=hand.filter(c=>c.suit===led);
    const winner=currentWinner(), partnerWinning=team(winner)===team(player);
    if(same.length){
      if(led!==state.trump)return same;
      const high=Math.max(...state.trick.filter(x=>x.card.suit===state.trump).map(x=>strength(x.card,state.trump)));
      const over=same.filter(c=>strength(c,state.trump)>high); return over.length?over:same;
    }
    if(partnerWinning)return hand;
    const trumps=hand.filter(c=>c.suit===state.trump); if(!trumps.length)return hand;
    const played=state.trick.filter(x=>x.card.suit===state.trump);
    if(!played.length)return trumps;
    const high=Math.max(...played.map(x=>strength(x.card,state.trump))),over=trumps.filter(c=>strength(c,state.trump)>high);
    return over.length?over:trumps;
  }
  function updateHUD(){
    $('usScore').textContent=state.scores[0];$('themScore').textContent=state.scores[1];$('roundNo').textContent=state.round;
    $('trumpBadge').textContent=state.trump||'—';$('usTricks').textContent=state.tricks[0];$('themTricks').textContent=state.tricks[1];
    for(let i=1;i<4;i++)$('count'+i).title=`${state.hands[i]?.length||0} cards`;
    document.querySelectorAll('.seat').forEach(el=>el.classList.toggle('active',Number(el.dataset.player)===state.turn));
    $('turnIndicator').textContent=state.phase==='play'?(state.turn===0?'YOUR TURN':`${NAMES[state.turn].toUpperCase()}'S TURN`):state.phase==='bid'?`${NAMES[state.bidder].toUpperCase()} TO BID`:'';
    renderHand();
    localizePage();
  }
  function renderHand(){
    const hand=$('hand');hand.innerHTML='';if(!state.hands[0])return;const legal=state.phase==='play'&&state.turn===0?new Set(legalCards(0).map(c=>c.id)):new Set();
    sortHand(state.hands[0]).forEach(card=>{const el=createCard(card,true);const ok=legal.has(card.id);if(state.phase==='play'&&state.turn===0&&!ok)el.classList.add('invalid');el.disabled=!ok;el.addEventListener('click',()=>playCard(0,card));hand.appendChild(el);});
  }
  function renderTrick(){const el=$('trick');el.innerHTML='';state.trick.forEach(({player,card})=>{const c=createCard(card);c.classList.add('played-card',`p${player}`);el.appendChild(c);});}
  function setContract(){ $('contractText').textContent=state.trump?`${NAMES[state.taker]} took ${state.trump} for Team ${team(state.taker)===0?'Nous':'Eux'}`:'Waiting for the deal'; }
  function actionPrompt(html){$('actionPanel').innerHTML=html;localizePage();}

  async function deal(){
    state.phase='deal';state.trump=null;state.taker=null;state.trick=[];state.tricks=[0,0];state.raw=[0,0];state.belote=[0,0];state.hands=[[],[],[],[]];state.deck=shuffle(makeDeck());
    $('trick').innerHTML='';setContract();
    for(let n=0;n<5;n++)for(let p=1;p<=4;p++)state.hands[(state.dealer+p)%4].push(state.deck.shift());
    state.turned=state.deck.shift();state.bidRound=1;state.bidPasses=0;state.bidder=(state.dealer+1)%4;state.phase='bid';
    actionPrompt('<div class="prompt"><small>THE TURNED CARD</small><b>Choose the trump</b></div>');updateHUD();await delay(400);runBidTurn();
  }
  function bidValue(player,suit){return state.hands[player].filter(c=>c.suit===suit).reduce((s,c)=>s+points(c,suit)+(c.rank==='J'?10:0)+(c.rank==='9'?7:0),0)+(state.turned.suit===suit?points(state.turned,suit):0);}
  function bestSuit(player,exclude){return SUITS.filter(s=>s!==exclude).map(s=>({s,v:bidValue(player,s)})).sort((a,b)=>b.v-a.v)[0];}
  async function runBidTurn(){
    updateHUD(); const p=state.bidder;
    if(p===0){
      const turned=`<div class="turned"><div class="card ${state.turned.suit==='♥'||state.turned.suit==='♦'?'red':''}">${cardHTML(state.turned)}</div></div>`;
      if(state.bidRound===1)actionPrompt(`${turned}<div class="prompt"><small>FIRST ROUND</small><b>Take ${state.turned.suit} as trump?</b></div><button class="primary" id="takeBtn">Take ${state.turned.suit}</button><button id="passBtn">Pass</button>`);
      else actionPrompt(`${turned}<div class="prompt"><small>SECOND ROUND</small><b>Choose another suit</b></div>${SUITS.filter(s=>s!==state.turned.suit).map(s=>`<button class="suit" data-suit="${s}">${s}</button>`).join('')}<button id="passBtn">Pass</button>`);
      $('passBtn').onclick=()=>bid(false); if($('takeBtn'))$('takeBtn').onclick=()=>bid(true,state.turned.suit);document.querySelectorAll('[data-suit]').forEach(b=>b.onclick=()=>bid(true,b.dataset.suit));
    }else{
      actionPrompt(`<div class="prompt"><small>${state.bidRound===1?'FIRST':'SECOND'} ROUND</small><b>${NAMES[p]} is thinking…</b></div>`);await delay(650);
      const choice=state.bidRound===1?{s:state.turned.suit,v:bidValue(p,state.turned.suit)}:bestSuit(p,state.turned.suit);
      const threshold=state.bidRound===1?38:43;bid(choice.v>=threshold,choice.s);
    }
  }
  async function bid(take,suit){
    tone(take?560:260);const p=state.bidder;
    if(take){state.trump=suit;state.taker=p;toast(`${NAMES[p]} takes ${suit}`);await finishDeal();return;}
    toast(`${NAMES[p]} passes`);state.bidPasses++;
    if(state.bidPasses===4&&state.bidRound===1){state.bidRound=2;state.bidPasses=0;state.bidder=(state.dealer+1)%4;await delay(350);runBidTurn();return;}
    if(state.bidPasses===4&&state.bidRound===2){toast('All pass — new deal');state.dealer=(state.dealer+1)%4;await delay(800);deal();return;}
    state.bidder=(state.bidder+1)%4;await delay(250);runBidTurn();
  }
  async function finishDeal(){
    state.hands[state.taker].push(state.turned);
    for(let p=0;p<4;p++){const need=p===state.taker?2:3;for(let i=0;i<need;i++)state.hands[p].push(state.deck.shift());}
    const holder=state.hands.findIndex(h=>h.some(c=>c.suit===state.trump&&c.rank==='K')&&h.some(c=>c.suit===state.trump&&c.rank==='Q'));
    if(holder>=0){state.belote[team(holder)]=20;toast(`${NAMES[holder]} has Belote–Rebelote!`);}
    state.leader=(state.dealer+1)%4;state.turn=state.leader;state.phase='play';setContract();actionPrompt('<div class="prompt"><small>PLAY THE HAND</small><b>Follow suit · cut when required</b></div>');updateHUD();await delay(600);advanceTurn();
  }
  function aiCard(player){
    const legal=legalCards(player),winner=state.trick.length?currentWinner():null,partner=winner!==null&&team(winner)===team(player);
    const sorted=[...legal].sort((a,b)=>points(a,state.trump)-points(b,state.trump)||strength(a,state.trump)-strength(b,state.trump));
    if(partner)return sorted[0];
    for(const card of sorted){if(!state.trick.length)return card;const test=[...state.trick,{player,card}];if(currentWinner(test)===player)return card;}
    return sorted[0];
  }
  async function advanceTurn(){if(state.phase!=='play')return;updateHUD();if(state.turn!==0){await delay(620);playCard(state.turn,aiCard(state.turn));}}
  async function playCard(player,card){
    if(state.phase!=='play'||state.turn!==player||!legalCards(player).some(c=>c.id===card.id))return;
    state.hands[player].splice(state.hands[player].findIndex(c=>c.id===card.id),1);state.trick.push({player,card});tone(330+strength(card,state.trump)*30);renderTrick();updateHUD();
    if(state.trick.length<4){state.turn=(state.turn+1)%4;await delay(180);advanceTurn();return;}
    state.phase='resolve';await delay(850);const winner=currentWinner(),t=team(winner),trickPoints=state.trick.reduce((s,x)=>s+points(x.card,state.trump),0);state.raw[t]+=trickPoints;state.tricks[t]++;toast(`${NAMES[winner]} wins the trick · ${trickPoints} pts`);state.leader=winner;state.turn=winner;state.trick=[];renderTrick();updateHUD();
    if(state.hands[0].length===0){state.raw[t]+=10;await delay(650);endRound();}else{state.phase='play';await delay(500);advanceTurn();}
  }
  function endRound(){
    state.phase='round';const takeTeam=team(state.taker),def=1-takeTeam;let awarded=[...state.raw];let result;
    if(state.tricks[def]===0){awarded=[0,0];awarded[takeTeam]=252;result=`Capot! Team ${takeTeam===0?'Nous':'Eux'} sweeps every trick.`;}
    else if(state.raw[takeTeam]<82){awarded=[0,0];awarded[def]=162;result=`Dedans! ${NAMES[state.taker]}'s contract falls.`;}
    else result=`Contract made by Team ${takeTeam===0?'Nous':'Eux'}.`;
    awarded[0]+=state.belote[0];awarded[1]+=state.belote[1];state.scores[0]+=awarded[0];state.scores[1]+=awarded[1];updateHUD();
    const winner=state.scores[0]>=501||state.scores[1]>=501;
    actionPrompt(`<div class="round-result"><div><small>${winner?'MATCH COMPLETE':'ROUND COMPLETE'}</small><strong>${result}</strong></div><span>Nous +${awarded[0]} · Eux +${awarded[1]}</span></div><button class="primary" id="nextBtn">${winner?'Play again':'Next deal'}</button>`);
    $('nextBtn').onclick=()=>{if(winner){state.scores=[0,0];state.round=1;}else state.round++;state.dealer=(state.dealer+1)%4;deal();};
  }
  $('rulesBtn').onclick=()=>$('rulesDialog').showModal();document.querySelector('#rulesDialog .close').onclick=()=>$('rulesDialog').close();
  $('soundBtn').onclick=()=>{state.sound=!state.sound;$('soundBtn').textContent=tr(state.sound?'Sound on':'Sound off');};
  deal();
})();
