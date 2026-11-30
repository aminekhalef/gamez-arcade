"use strict";

const suits = { "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" };
const ranks = ["A", "2", "3", "4", "5", "6", "7", "Q", "J", "K"];
const deckCards = Object.keys(suits).flatMap(suit =>
  ranks.map((rank, index) => ({ id: rank + suit, rank, suit, value: index + 1 }))
);

function shuffledDeck(random) {
  const cards = [...deckCards];
  for (let index = cards.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [cards[index], cards[swap]] = [cards[swap], cards[index]];
  }
  return cards;
}

function startRound(match, random = Math.random) {
  let deck, table;
  do {
    deck = shuffledDeck(random);
    table = deck.splice(0, 4);
  } while (table.some(card => table.filter(other => other.value === card.value).length >= 3));

  match.round++;
  match.current = {
    deck, table, hands: [[], []], piles: [[], []], sweeps: [0, 0],
    turn: (match.round - 1) % 2, lastCapture: null, result: null, winner: null
  };
  deal(match.current);
}

function deal(round) {
  round.hands = [round.deck.splice(0, 3), round.deck.splice(0, 3)];
}

function captures(card, table) {
  const matches = table.filter(item => item.value === card.value);
  if (matches.length) return matches.map(item => [item]);
  const options = [];
  function visit(start, remaining, picked) {
    if (!remaining) {
      options.push(picked);
      return;
    }
    for (let index = start; index < table.length; index++) {
      const next = table[index];
      if (next.value <= remaining) visit(index + 1, remaining - next.value, [...picked, next]);
    }
  }
  visit(0, card.value, []);
  return options;
}

function sameCards(cards, ids) {
  return cards.length === ids.length && cards.every(card => ids.includes(card.id));
}

function takesSevenOfDiamonds(card, taken) {
  return Boolean(taken?.length && (card.id === "7♦" || taken.some(item => item.id === "7♦")));
}

function tally(round) {
  const counts = round.piles.map(pile => ({
    cards: pile.length,
    diamonds: pile.filter(card => card.suit === "♦").length,
    sevens: pile.filter(card => card.value === 7).length,
    sixes: pile.filter(card => card.value === 6).length,
    hayya: Number(pile.some(card => card.id === "7♦"))
  }));
  function majority(left, right) {
    return [Number(left > right), Number(right > left)];
  }
  const [a, b] = counts;
  const rows = [
    ["Karta", ...majority(a.cards, b.cards)],
    ["Dineri", ...majority(a.diamonds, b.diamonds)],
    ["Bermila", ...majority(a.sevens * 5 + a.sixes, b.sevens * 5 + b.sixes)],
    ["7ayya", a.hayya, b.hayya],
    ["Chkobba", ...round.sweeps]
  ];
  const points = [0, 0];
  for (const [, left, right] of rows) {
    points[0] += left;
    points[1] += right;
  }
  return { rows, points };
}

function playMove(match, player, cardId, targetIds) {
  const round = match.current;
  if (round.result || round.turn !== player) return null;
  const hand = round.hands[player];
  const card = hand.find(item => item.id === cardId);
  if (!card) return null;
  const options = captures(card, round.table);
  const chosen = options.find(option => sameCards(option, targetIds));
  if (options.length ? !chosen : targetIds.length > 0) return null;
  const final = !round.deck.length && round.hands.flat().length === 1;
  const sweep = Boolean(chosen && chosen.length === round.table.length && !final);

  hand.splice(hand.indexOf(card), 1);
  if (chosen) {
    round.piles[player].push(card, ...chosen);
    round.table = round.table.filter(item => !chosen.includes(item));
    round.lastCapture = player;
    if (sweep) round.sweeps[player]++;
  } else {
    round.table.push(card);
  }

  const dealt = !final && round.hands.every(cards => cards.length === 0);
  if (final) {
    if (round.lastCapture !== null) round.piles[round.lastCapture].push(...round.table);
    round.table = [];
    round.result = tally(round);
    match.scores = match.scores.map((score, index) => score + round.result.points[index]);
    const [you, bot] = match.scores;
    if (Math.max(you, bot) >= match.target && you !== bot) round.winner = you > bot ? 0 : 1;
  } else {
    if (dealt) deal(round);
    round.turn = 1 - player;
  }

  return { card, chosen, sweep, dealt };
}

function computerMove(round) {
  const final = !round.deck.length && round.hands.flat().length === 1;
  const moves = round.hands[1].flatMap(card => {
    const options = captures(card, round.table);
    return (options.length ? options : [[]]).map(taken => {
      const captured = taken.length ? [card, ...taken] : [];
      const rest = taken.length ? round.table.filter(item => !taken.includes(item)) : [...round.table, card];
      const sum = rest.reduce((total, item) => total + item.value, 0);
      const sweep = taken.length > 0 && rest.length === 0 && !final;
      const value = captured.reduce((total, item) => total + 1 + (item.suit === "♦" ? 2 : 0)
        + (item.value === 7 ? 2 : 0) + (item.id === "7♦" ? 10 : 0), 0);
      const risk = rest.length && sum <= 10 && !final ? 4 : 0;
      return { card, taken, score: value + (sweep ? 15 : 0) - risk };
    });
  });
  return moves.reduce((best, move) => move.score > best.score ? move : best);
}

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const target = get("target");
  const play = get("play");
  const restart = get("restart");
  const celebration = get("celebration");
  const sound = get("sound");
  const shake = get("shake");
  const dealLayer = get("deal-layer");
  const hookahScene = get("hookah-scene");
  const board = get("board");
  const params = new URLSearchParams(location.search);
  const online = params.get("mode") === "online" && window.parent !== window;
  const french = params.get("lang") === "fr";
  const t = (english, fr) => french ? fr : english;
  if (french) {
    document.documentElement.lang = "fr";
    document.title = "Chkobba Café — Jeu de cartes tunisien";
    document.querySelectorAll("[data-fr]").forEach(element => { element.textContent = element.dataset.fr; });
    document.querySelectorAll("[data-fr-label]").forEach(element => element.setAttribute("aria-label", element.dataset.frLabel));
    document.querySelectorAll("[data-fr-title]").forEach(element => { element.title = element.dataset.frTitle; });
  }
  let onlineTable, latestOnlineTable, replayingOnline = false;
  const previousOnlineSpecial = new Set();
  const rankNames = french ? { A: "As", Q: "Dame", J: "Valet", K: "Roi" } : { A: "Ace", Q: "Queen", J: "Jack", K: "King" };
  const suitNames = french ? { "♠": "pique", "♥": "cœur", "♦": "carreau", "♣": "trèfle" } : suits;
  const computerName = t("Computer", "L’ordinateur");
  const playerName = t("You", "Vous");
  const nextRoundLabel = t("Next round", "Manche suivante");
  const winText = t("You won the match!", "Vous avez gagné la partie !");
  const soloLossText = t("The computer won the match.", "L’ordinateur a gagné la partie.");
  const capturedCards = count => t(`${count} captured cards`, `${count} carte${count === 1 ? "" : "s"} prise${count === 1 ? "" : "s"}`);
  let match, selected, selectedIds, log, botTimer, botMove, motion, requestedTarget;
  let celebrationTimer;
  let tableShake, callout;
  let hookahTimer, hookahSource;
  let roundIntro = null;
  let previousSpecial, audio;
  let soundOn = true;
  let shakePreference;
  const activeSounds = new Set();
  const cardRecording = loadRecording("./card-sounds.mp3");
  const shuffleRecording = loadRecording("./card-mixing.mp3");
  const hookahRecording = loadRecording("./hookah-bubbling.mp3?v=2");
  const cheerRecording = loadRecording("./crowd-cheer.mp3");
  try { soundOn = localStorage.getItem("chkobba-sound") !== "off"; } catch {}
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  try { shakePreference = localStorage.getItem("chkobba-shake"); } catch {}

  function shakeEnabled() {
    return shakePreference ? shakePreference === "on" : !reduceMotion.matches;
  }

  function updateShakeButton() {
    const enabled = shakeEnabled();
    shake.textContent = enabled ? t("Shake on", "Vibrations activées") : t("Shake off", "Vibrations désactivées");
    shake.setAttribute("aria-pressed", String(enabled));
  }

  function cardName(card) {
    return (rankNames[card.rank] ?? card.rank) + t(" of ", " de ") + suitNames[card.suit];
  }

  function resetSelection() {
    selected = null;
    selectedIds = [];
  }

  function newMatch(goal) {
    clearTimeout(botTimer);
    motion?.animations.forEach(animation => animation.cancel());
    match = { target: goal, scores: [0, 0], round: 0, current: null };
    target.value = String(goal);
    get("reset").disabled = false;
    nextRound();
  }

  function nextRound() {
    tableShake?.cancel();
    stopCallout();
    stopHookah();
    roundIntro?.animations.forEach(animation => animation.cancel());
    dealLayer.replaceChildren();
    startRound(match);
    resetSelection();
    clearTimeout(celebrationTimer);
    celebration.replaceChildren();
    previousSpecial = [false, false];
    log = [];
    botMove = null;
    motion = null;
    showDeal(true);
    scheduleHookah();
  }

  function showDeal(opening) {
    roundIntro = !reduceMotion.matches && typeof dealLayer.animate === "function"
      ? { opening, label: opening ? t("Shuffling cards…", "Mélange des cartes…") : t("Dealing new hands…", "Nouvelle distribution…"), animations: [] } : null;
    render();
    // The original recording is longer than the opening shuffle and deal.
    if (opening) playRecording(shuffleRecording, .18, 3.12);
    if (roundIntro) roundIntro.finished = animateDeal(roundIntro);
    else scheduleBot();
  }

  function cardBack() {
    const back = document.createElement("div");
    back.className = "card back";
    back.textContent = "✦";
    back.setAttribute("aria-hidden", "true");
    return back;
  }

  async function animateDeal(intro) {
    const table = intro.opening ? [...get("table").children] : [];
    const hand = [...get("hand").children];
    const otherHands = online
      ? [...get("online-opponents").querySelectorAll(".opponent-cards")].map(group => [...group.children])
      : [[...get("bot").children]];
    const dealOrder = Array.from({ length: 3 }, (_, index) => [hand[index], ...otherHands.map(cards => cards[index])]).flat();
    const destinations = [...table, ...dealOrder].filter(Boolean);
    destinations.forEach(card => { card.style.visibility = "hidden"; });

    const layer = dealLayer.getBoundingClientRect();
    const tableArea = get("table").getBoundingClientRect();
    const center = { x: layer.width / 2, y: tableArea.top - layer.top + tableArea.height / 2 };
    function animateBack(frames, options, destination) {
      const card = cardBack();
      card.classList.add("dealing-back");
      card.style.left = center.x + "px";
      card.style.top = center.y + "px";
      dealLayer.append(card);
      const animation = card.animate(frames, { fill: "both", ...options });
      intro.animations.push(animation);
      return animation.finished.catch(() => {}).then(() => {
        if (!destination || roundIntro !== intro) return;
        card.remove();
        destination.style.visibility = "";
      });
    }

    const stack = "translate(-50%, -50%)";
    const shuffleCount = intro.opening ? 8 : 0;
    await Promise.all(Array.from({ length: shuffleCount }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      const offset = Math.floor(index / 2);
      return animateBack([
        { transform: stack + ` translate(${offset * 2}px, ${-offset * 2}px)` },
        { transform: stack + ` translate(${side * (55 + offset * 4)}px, ${offset * -4}px) rotate(${side * 18}deg)`, offset: .38 },
        { transform: stack + ` translate(${side * 15}px, ${offset * -2}px) rotate(${side * 7}deg)`, offset: .74 },
        { transform: stack + ` translate(${offset}px, ${-offset}px)` }
      ], { duration: 1050 + offset * 50, easing: "ease-in-out" });
    }));
    if (roundIntro !== intro) return;

    intro.label = intro.opening ? t("Dealing cards…", "Distribution des cartes…") : t("Dealing new hands…", "Nouvelle distribution…");
    get("status").textContent = intro.label;
    // Leave a small draw stack on the felt while the opening cards travel.
    while (dealLayer.children.length > 3) dealLayer.lastElementChild.remove();
    await Promise.all(destinations.map((card, index) => {
      const rect = card.getBoundingClientRect();
      const x = rect.left - layer.left + rect.width / 2 - center.x;
      const y = rect.top - layer.top + rect.height / 2 - center.y;
      return animateBack([
        { transform: stack, opacity: 0 },
        { transform: stack + ` translate(${x * .16}px, ${y * .16 - 10}px) rotate(-9deg)`, opacity: 1, offset: .2 },
        { transform: stack + ` translate(${x}px, ${y}px)`, opacity: 1 }
      ], { duration: 450, delay: index * (intro.opening ? 150 : 80), easing: "cubic-bezier(.2,.65,.35,1)" }, card);
    }));
    if (roundIntro !== intro) return;
    dealLayer.replaceChildren();
    roundIntro = null;
    render();
    scheduleBot();
  }

  function cardFace(card, element) {
    element.className = "card";
    if (card.suit === "♦" || card.suit === "♥") element.classList.add("red");
    element.setAttribute("aria-label", cardName(card) + t(", value ", ", valeur ") + card.value);
    const svgNamespace = "http://www.w3.org/2000/svg";
    const artwork = document.createElementNS(svgNamespace, "svg");
    artwork.setAttribute("class", "card-art");
    artwork.setAttribute("viewBox", "0 0 169.075 244.640");
    artwork.setAttribute("preserveAspectRatio", "none");
    artwork.setAttribute("aria-hidden", "true");
    artwork.setAttribute("focusable", "false");
    const face = document.createElementNS(svgNamespace, "use");
    face.setAttribute("href", "#card-" + card.rank + "-" + suits[card.suit]);
    artwork.append(face);
    element.append(artwork);
  }

  function cardButton(card, { disabled, selected: active, pickable, onClick }) {
    const button = document.createElement("button");
    cardFace(card, button);
    button.type = "button";
    if (active) button.classList.add("selected");
    if (pickable) button.classList.add("pickable");
    button.setAttribute("aria-pressed", String(Boolean(active)));
    button.disabled = disabled;
    button.addEventListener("click", onClick);
    return button;
  }

  function updateSelection(cardId, area) {
    render();
    findCard(area, cardId)?.focus();
  }

  function findCard(area, cardId) {
    return [...get(area).children].find(element => element.dataset.card === cardId);
  }

  function renderOnlineStatus() {
    const { room, myTurn, isHost, busy, error } = onlineTable;
    if (motion || roundIntro) return undefined;
    if (room.phase === "finished") {
      play.textContent = busy ? t("Starting…", "Démarrage…") : t("Play again", "Rejouer");
      play.disabled = !isHost || busy || replayingOnline;
      if (error) return error;
      const teamPlay = room.players.length === 4;
      const myTeam = room.players.find(player => player.id === onlineTable.playerId)?.team;
      const winningPlayers = teamPlay ? room.players.filter(player => player.team === room.winningTeam) : [];
      const winner = room.players.find(player => player.id === room.winner);
      const won = teamPlay ? myTeam === room.winningTeam : room.winner === onlineTable.playerId;
      const winnerName = teamPlay ? winningPlayers.map(player => player.name).join(" + ") : winner?.name;
      const result = won ? winText : winnerName
        ? t(`${winnerName} won the match!`, `${winnerName} a gagné la partie !`)
        : t("Match complete.", "Partie terminée.");
      return isHost ? result : result + t(" Waiting for the host to start a rematch.", " En attendant que l’hôte relance la partie.");
    }
    if (room.roundOver) {
      play.textContent = nextRoundLabel;
      play.disabled = !isHost || busy || replayingOnline;
      return error || (isHost ? t("Round complete. Review the scorecard or deal the next round.", "Manche terminée. Consultez le bilan ou lancez la manche suivante.")
        : t("Waiting for the host to deal the next round…", "En attendant que l’hôte lance la manche suivante…"));
    }
    if (error) return error;
    if (busy) return t("Sending your move…", "Envoi de votre coup…");
    if (replayingOnline) return t("Updating the table…", "Mise à jour de la table…");
    const name = room.players[room.turn].name;
    return myTurn ? undefined : t(`Waiting for ${name}…`, `Au tour de ${name}…`);
  }

  function renderOnlineSeats() {
    const { room, playerId } = onlineTable;
    const active = motion?.actorId ?? (room.roundOver ? undefined : room.players[room.turn]?.id);
    const teamPlay = room.players.length === 4;
    const me = room.players.find(player => player.id === playerId);
    const opponents = room.players.filter(player => player.id !== playerId);
    get("online-opponents").replaceChildren(...opponents.map(player => {
      const seat = document.createElement("div");
      seat.className = "cafe-opponent";
      seat.dataset.player = player.id;
      seat.classList.toggle("active-seat", player.id === active);
      const header = document.createElement("div");
      header.className = "cafe-opponent-label";
      const name = document.createElement("span");
      const partner = teamPlay && player.team === me?.team;
      name.textContent = player.name + (partner ? t(" · Partner", " · Partenaire") : "");
      seat.classList.toggle("partner-seat", partner);
      const pile = document.createElement("span");
      pile.className = "capture-pile";
      pile.textContent = player.captured?.length ?? 0;
      pile.setAttribute("aria-label", capturedCards(player.captured?.length ?? 0));
      header.append(name, pile);
      const hand = document.createElement("div");
      hand.className = "opponent-cards cards";
      const count = player.id === motion?.actorId ? Math.max(0, motion.handCount - 1) : player.chkobbaHand?.length ?? 0;
      hand.setAttribute("aria-label", t(`${count} hidden cards in ${player.name}'s hand`, `Main de ${player.name} : ${count} carte(s) cachée(s)`));
      hand.replaceChildren(...Array.from({ length: count }, cardBack));
      seat.append(header, hand);
      return seat;
    }));
    const scoreSides = teamPlay
      ? [me.team, 1 - me.team].map(team => room.players.filter(player => player.team === team))
      : room.players.map(player => [player]);
    get("match-scores").replaceChildren(...scoreSides.map(players => {
      const tile = document.createElement("div");
      tile.className = "score";
      tile.classList.toggle("player", players.some(player => player.id === playerId));
      const names = players.map(player => player.id === playerId ? playerName : player.name);
      const name = names.join(" + ");
      const value = document.createElement("strong");
      value.textContent = players[0]?.score ?? 0;
      const detail = document.createElement("span");
      const captured = players.reduce((sum, player) => sum + (player.captured?.length ?? 0), 0);
      const sweeps = players.reduce((sum, player) => sum + (player.sweeps ?? 0), 0);
      detail.textContent = capturedCards(captured) + " · " + sweeps + t(" sweeps", " Chkobba");
      tile.append(name, value, detail);
      return tile;
    }));
  }

  function render() {
    const round = match.current;
    const ready = !roundIntro && !motion && !round.result && round.turn === 0 && !onlineTable?.busy && !replayingOnline;
    const options = selected ? captures(selected, round.table) : [];
    const directMatch = selected && round.table.some(card => card.value === selected.value);
    const complete = options.some(option => sameCards(option, selectedIds));
    get("round").textContent = t("Round ", "Manche ") + match.round;
    get("deck").textContent = round.deck.length + t(" cards in deck", " cartes dans la pioche");
    if (onlineTable) {
      renderOnlineSeats();
    } else {
      get("your-score").textContent = match.scores[0];
      get("bot-score").textContent = match.scores[1];
    }
    get("goal").textContent = t("Target · ", "Objectif · ") + match.target;
    get("sweeps").textContent = onlineTable ? "" : t("Sweeps · ", "Chkobba · ") + round.sweeps.join("–");
    for (const [player, id] of (onlineTable ? ["your-pile"] : ["your-pile", "bot-pile"]).entries()) {
      const count = round.piles[player].length;
      get(id).textContent = count;
      get(id).setAttribute("aria-label", capturedCards(count));
    }
    const hiddenCount = online ? 0 : round.hands[1].length - Number(motion?.player === 1);
    get("bot").replaceChildren(...Array.from({ length: hiddenCount }, cardBack));
    get("bot").setAttribute("aria-label", t(`${hiddenCount} hidden cards in computer hand`, `Main de l’ordinateur : ${hiddenCount} carte(s) cachée(s)`));
    const played = get("bot-played");
    if (botMove) {
      const face = document.createElement("div");
      face.setAttribute("role", "img");
      cardFace(botMove, face);
      played.replaceChildren(face);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "card-slot";
      placeholder.textContent = "—";
      played.replaceChildren(placeholder);
    }
    get("hand").replaceChildren(...round.hands[0].filter(card => card !== motion?.card).map(card => {
      const button = cardButton(card, {
        disabled: !ready, selected: selected === card,
        onClick() {
          selected = selected === card ? null : card;
          selectedIds = [];
          if (selected) {
            const choices = captures(card, round.table);
            if (choices.length === 1) selectedIds = choices[0].map(item => item.id);
          }
          updateSelection(card.id, "hand");
        }
      });
      button.dataset.card = card.id;
      return button;
    }));
    get("table").replaceChildren(...round.table.map(card => {
      const active = selectedIds.includes(card.id);
      const pickable = options.some(option => option.includes(card)
        && selectedIds.every(id => option.some(item => item.id === id)));
      const button = cardButton(card, {
        disabled: !ready || (!active && !pickable), selected: active, pickable,
        onClick() {
          selectedIds = active ? selectedIds.filter(id => id !== card.id) : [...selectedIds, card.id];
          updateSelection(card.id, "table");
        }
      });
      if (motion?.arrived && motion.taken.includes(card)) button.classList.add("capture-target");
      button.dataset.card = card.id;
      return button;
    }));
    if (motion) {
      const staged = document.createElement("div");
      staged.setAttribute("role", "img");
      cardFace(motion.card, staged);
      staged.classList.add("played-card");
      staged.dataset.card = motion.card.id;
      get("table").append(staged);
    } else if (!round.table.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = t("The table is clear", "La table est vide");
      get("table").append(empty);
    }

    play.textContent = t("Play card", "Jouer la carte");
    play.disabled = !ready || !selected || (options.length > 0 && !complete);
    let status;
    if (roundIntro) {
      status = roundIntro.label;
    } else if (round.result) {
      play.disabled = false;
      play.textContent = round.winner === null ? nextRoundLabel : t("Play again", "Rejouer");
      if (round.winner !== null) {
        status = round.winner === 0 ? winText : soloLossText;
      } else if (match.scores[0] >= match.target && match.scores[0] === match.scores[1]) {
        status = t("Match tied at the target. Play another round.", "Égalité à l’objectif. Jouez une autre manche.");
      } else {
        status = t("Round complete. See the scorecard for your points.", "Manche terminée. Consultez le bilan pour voir vos points.");
      }
    } else if (motion) {
      const { card, taken, player, arrived, actorName } = motion;
      status = (player === 0 ? t("You play ", "Vous jouez ") : (actorName ?? computerName) + t(" plays ", " joue ")) + cardName(card);
      status += arrived && taken.length
        ? (player === 0 ? t(" and take ", " et prenez ") : t(" and takes ", " et prend ")) + taken.map(cardName).join(" + ") + "." : ".";
    } else if (!ready) {
      status = t("Computer’s turn…", "Au tour de l’ordinateur…");
    } else if (!selected) {
      status = t("Your turn. Choose a card from your hand.", "À vous de jouer. Choisissez une carte de votre main.");
    } else if (!options.length) {
      status = t("This card goes on the table.", "Cette carte sera posée sur la table.");
      play.textContent = t("Lay card", "Poser la carte");
    } else if (complete) {
      status = selectedIds.length === round.table.length && (round.deck.length || round.hands.flat().length > 1)
        ? t("Clear the table for a Chkobba!", "Videz la table pour marquer une Chkobba !")
        : selectedIds.length === 1 ? t("Capture 1 card.", "Prenez 1 carte.") : t(`Capture ${selectedIds.length} cards.`, `Prenez ${selectedIds.length} cartes.`);
      play.textContent = t("Capture", "Prendre");
    } else {
      status = directMatch ? t("A direct match has priority. Choose one card of the same value.", "Une carte de même valeur est prioritaire. Sélectionnez-en une seule.") :
        t(`Choose cards totaling ${selected.value}.`, `Choisissez des cartes qui totalisent ${selected.value}.`);
      play.textContent = t("Capture", "Prendre");
    }
    get("status").textContent = (onlineTable && renderOnlineStatus()) ?? status;
    get("score-empty").hidden = Boolean(match.lastResult);
    get("breakdown").hidden = !match.lastResult;
    if (match.lastResult) {
      const { rows, points, number } = match.lastResult;
      get("round-heading").textContent = t(`Round ${number} scorecard`, `Bilan de la manche ${number}`);
      get("details").replaceChildren(...(points ? [...rows, ["Total", ...points]] : rows).map(values => {
        const row = document.createElement("tr");
        if (!points) {
          const cell = row.insertCell();
          cell.colSpan = 3;
          cell.textContent = values[0];
          return row;
        }
        for (const value of values) row.insertCell().textContent = value;
        return row;
      }));
    } else {
      get("round-heading").textContent = t("Round scorecard", "Bilan de la manche");
    }
    get("log").replaceChildren(...(log.length ? log : [t("Moves appear here as you play.", "Les coups joués apparaîtront ici.")]).map(line => {
      const entry = document.createElement("p");
      entry.className = "small";
      entry.textContent = line;
      return entry;
    }));
  }

  function unlockSound() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!soundOn || !Audio) return;
    try {
      audio ??= new Audio();
      if (audio.state !== "running") audio.resume().catch(() => {});
    } catch {}
  }

  function updateSoundButton() {
    sound.textContent = soundOn ? t("Sound on", "Son activé") : t("Sound off", "Son désactivé");
    sound.setAttribute("aria-pressed", String(soundOn));
  }

  function playTone(frequency, delay, duration, type, peak, endFrequency = frequency) {
    if (!soundOn || audio?.state !== "running") return;
    const start = audio.currentTime + delay;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const end = start + duration;
    tone.type = type;
    tone.frequency.setValueAtTime(frequency, start);
    tone.frequency.exponentialRampToValueAtTime(endFrequency, end);
    volume.gain.setValueAtTime(.001, start);
    volume.gain.exponentialRampToValueAtTime(peak, start + Math.min(.018, duration / 4));
    volume.gain.exponentialRampToValueAtTime(.001, end);
    tone.connect(volume);
    volume.connect(audio.destination);
    activeSounds.add(tone);
    tone.onended = () => activeSounds.delete(tone);
    tone.start(start);
    tone.stop(end);
  }

  function loadRecording(path) {
    return {
      data: fetch(path)
        .then(response => response.ok ? response.arrayBuffer() : null)
        .catch(() => null)
    };
  }

  async function playRecording(recording, offset, end, { level = .7, fade = .012 } = {}) {
    if (!soundOn || !audio) return;
    const round = match.current;
    recording.buffer ??= recording.data
      .then(data => data && audio.decodeAudioData(data))
      .catch(() => null);
    const buffer = await recording.buffer;
    if (!buffer || !soundOn || round !== match.current) return;
    if (audio.state !== "running") await audio.resume().catch(() => {});
    if (audio.state !== "running" || !soundOn || round !== match.current) return;

    const duration = Math.min(buffer.duration, end) - offset;
    if (duration < .02) return;
    const source = audio.createBufferSource();
    const volume = audio.createGain();
    const start = audio.currentTime;
    source.buffer = buffer;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(level, start + .006);
    volume.gain.setValueAtTime(level, start + duration - fade);
    volume.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(volume).connect(audio.destination);
    activeSounds.add(source);
    source.onended = () => {
      activeSounds.delete(source);
      source.disconnect();
      volume.disconnect();
    };
    source.start(start, offset, duration);
    return source;
  }

  function stopHookah() {
    clearTimeout(hookahTimer);
    hookahTimer = null;
    if (hookahSource) {
      activeSounds.delete(hookahSource);
      hookahSource.stop();
      hookahSource = null;
    }
    hookahScene.hidden = true;
  }

  function scheduleHookah() {
    if (!soundOn || !match?.current || match.current.result) return;
    const clipDuration = 15;
    const timer = setTimeout(async () => {
      if (!document.hidden && !roundIntro && !celebration.childElementCount) {
        const source = await playRecording(hookahRecording, 0, clipDuration, { level: .6, fade: .35 });
        if (hookahTimer !== timer) {
          source?.stop();
          return;
        }
        if (source) {
          hookahSource = source;
          hookahScene.style.setProperty("--hookah-duration", Math.min(source.buffer.duration, clipDuration) + "s");
          hookahScene.hidden = false;
          source.addEventListener("ended", () => {
            if (hookahSource !== source) return;
            hookahSource = null;
            hookahScene.hidden = true;
          }, { once: true });
        }
      }
      scheduleHookah();
    }, 18000 + Math.random() * 22000);
    hookahTimer = timer;
  }

  function stopCallout() {
    if (!callout) return;
    callout = null;
    window.speechSynthesis.cancel();
  }

  function speakTunisian(text, player) {
    const speech = window.speechSynthesis;
    if (!soundOn || !speech || !window.SpeechSynthesisUtterance) return;
    const voices = speech.getVoices();
    const tunisian = voices.filter(voice => /^(?:ar-TN|aeb)(?:-|$)/i.test(voice.lang.replaceAll("_", "-")));
    const available = tunisian.length ? tunisian : voices.filter(voice => /^ar(?:[-_]|$)/i.test(voice.lang));
    const voice = available[player] ?? available[0];
    if (!voice) return;
    stopCallout();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 1;
    utterance.pitch = player === 0 ? 1.06 : .92;
    utterance.volume = .85;
    callout = utterance;
    utterance.onend = utterance.onerror = () => {
      if (callout === utterance) callout = null;
    };
    speech.speak(utterance);
  }

  function showCelebration(text, detail, style, duration) {
    clearTimeout(celebrationTimer);
    const badge = document.createElement("div");
    badge.className = "celebration-badge " + style;
    const title = document.createElement("strong");
    title.lang = "aeb-Arab";
    title.dir = "rtl";
    title.textContent = text;
    const description = document.createElement("span");
    description.textContent = detail;
    badge.append(title, description);
    celebration.replaceChildren(badge);
    celebrationTimer = setTimeout(() => celebration.replaceChildren(), duration);
  }

  function celebrateMatch(winner, special) {
    const won = winner === 0;
    const text = won ? "مبروك عليك! ربحت الماتش!" : "هالمرّة الكمبيوتر ربح. نعاودو؟";
    showCelebration(text, won ? winText : soloLossText,
      won ? "match-win" : "match-loss", 4200);
    if (!special) {
      const notes = won ? [392, 523.25, 659.25, 783.99] : [330, 261.63];
      notes.forEach((note, index) => playTone(note, index * .12, .25, "triangle", .09));
    }
    speakTunisian(text, winner);
  }

  function celebrate(player, hayya, sweep, savage, actorName) {
    const event = hayya && sweep ? "7ayya ♦ + Chkobba!" : sweep ? "Chkobba!" : "7ayya ♦";
    const text = hayya && sweep ? "حيّة وشكبّة!" : sweep ? "شكبّة! الطاولة تفرغت!" : "هاذي الحيّة!";
    const who = player === 0 ? playerName : actorName ?? computerName;
    const verb = player === 0 ? " avez" : " a";
    const detail = who + (hayya && sweep ? t(" captured 7♦ and cleared the table", verb + " pris le 7♦ et vidé la table")
      : sweep ? t(" cleared the table", verb + " vidé la table") : t(" captured the seven of diamonds", verb + " pris le sept de carreau"));
    showCelebration(text, event + " · " + detail,
      savage ? "savage-badge" : sweep ? "sweep-badge" : "hayya-badge", savage ? 2800 : 2400);

    if (shakeEnabled()) {
      tableShake?.cancel();
      const strength = savage ? 19 : 14;
      tableShake = board.animate?.([
        { transform: "none" },
        { transform: `translate(${-strength}px, -5px) rotate(-1.1deg)`, offset: .09 },
        { transform: `translate(${strength}px, 4px) rotate(1deg)`, offset: .19 },
        { transform: `translate(${-strength * .65}px, -3px) rotate(-.7deg)`, offset: .30 },
        { transform: `translate(${strength * .45}px, 2px) rotate(.5deg)`, offset: .42 },
        { transform: "translate(-4px, -1px) rotate(-.25deg)", offset: .57 },
        { transform: "translateX(2px)", offset: .73 },
        { transform: "none" }
      ], { duration: 560 });
      tableShake?.finished.catch(() => {});
      window.navigator?.vibrate?.(savage ? [75, 45, 90] : [55, 35, 65]);
    }
    if (!reduceMotion.matches) {
      const smoke = document.createElement("div");
      smoke.className = "savage-smoke" + (hayya && !sweep ? " rose-smoke" : "");
      smoke.setAttribute("aria-hidden", "true");
      for (let index = 0; index < 7; index++) {
        const cloud = document.createElement("span");
        cloud.style.setProperty("--drift", (index - 3) * 14 + "%");
        cloud.style.setProperty("--lift", (-16 - index % 3 * 12) + "px");
        cloud.style.setProperty("--delay", (sweep ? 470 : 60) + index % 3 * 55 + "ms");
        smoke.append(cloud);
      }
      celebration.append(smoke);

      const burst = document.createElement("div");
      burst.className = "celebration-burst";
      burst.setAttribute("aria-hidden", "true");
      const count = savage ? 36 : sweep ? 28 : 20;
      for (let index = 0; index < count; index++) {
        const spark = document.createElement("span");
        const angle = index * 2 * Math.PI / count;
        const distance = (savage ? 128 : sweep ? 110 : 90) + (index % 3) * 9;
        spark.style.setProperty("--x", Math.round(Math.cos(angle) * distance) + "px");
        spark.style.setProperty("--y", Math.round(Math.sin(angle) * distance * .55) + "px");
        spark.style.setProperty("--delay", (index % 4) * 32 + "ms");
        spark.textContent = hayya && ((!sweep && !savage) || index % 3 === 0) ? "♦" : "✦";
        burst.append(spark);
      }
      celebration.append(burst);
    }
    if (sweep) {
      const drop = document.createElement("div");
      drop.className = "mic-drop";
      drop.setAttribute("aria-hidden", "true");
      const smoke = document.createElement("span");
      smoke.className = "mic-smoke";
      const microphone = document.createElement("span");
      microphone.className = "microphone";
      drop.append(smoke, microphone);
      celebration.append(drop);
    }
    speakTunisian(savage ? "يا سلام! " + text : text, player);
  }

  function finishTurn(player, card, taken) {
    const move = playMove(match, player, card.id, taken.map(item => item.id));
    motion = null;
    if (!move) {
      render();
      return;
    }
    if (player === 1) botMove = card;
    const who = player === 0 ? playerName : computerName;
    const verb = player === 0 ? " avez" : " a";
    const action = move.chosen ? t(" took ", verb + " pris ") + move.chosen.map(item => item.id).join(" + ") + t(" with ", " avec ")
      : t(" played ", verb + " joué ");
    const hayya = takesSevenOfDiamonds(move.card, move.chosen);
    const special = hayya || move.sweep;
    const savage = special && previousSpecial[player];
    previousSpecial[player] = special;
    const highlights = [hayya && "7ayya", move.sweep && "Chkobba!"].filter(Boolean);
    log = [[who + action + card.id, ...highlights].join(" · "), ...log].slice(0, 3);
    const round = match.current;
    if (round.result) {
      stopHookah();
      match.lastResult = { ...round.result, number: match.round };
    }
    resetSelection();
    if (move.dealt) showDeal(false);
    else render();
    if (special) playRecording(cheerRecording, .08, 2.7, { level: .32, fade: .3 });
    if (round.winner !== null) celebrateMatch(round.winner, special);
    else if (special) celebrate(player, hayya, move.sweep, savage);
    if (!move.dealt) scheduleBot(special && shakeEnabled() ? 610 : 350);
  }

  function slide(element, frames, duration, easing = "cubic-bezier(.22,.68,.26,1)") {
    element.classList.add("in-flight");
    const animation = element.animate(frames, {
      duration, easing, fill: "both"
    });
    motion.animations.push(animation);
    return animation.finished.catch(() => {});
  }

  function gatherComputerCapture(card, taken, pile) {
    const staged = findCard("table", card.id);
    const landing = staged.getBoundingClientRect();
    const stackX = landing.left + landing.width / 2;
    const stackY = landing.top + landing.height / 2;
    const pileX = pile.left + pile.width / 2;
    const pileY = pile.top + pile.height / 2;

    return Promise.all([...taken, card].map((item, index, cards) => {
      const element = findCard("table", item.id);
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const depth = cards.length - index - 1;
      const spread = depth * 2;
      element.style.zIndex = String(2 + index);

      // Gather under the played card, then carry the stack with one shared trajectory.
      return slide(element, [
        { offset: 0, transform: "none", opacity: 1, easing: "ease-in-out" },
        { offset: .45, transform: `translate(${stackX - x - spread}px, ${stackY - y + spread}px) rotate(${depth * -2}deg)`, opacity: 1, easing: "ease-in-out" },
        { offset: .88, transform: `translate(${pileX - x - spread * .3}px, ${pileY - y + spread * .3}px) scale(.38)`, opacity: 1 },
        { offset: 1, transform: `translate(${pileX - x}px, ${pileY - y}px) scale(.26)`, opacity: 0 }
      ], 640, "linear");
    }));
  }

  function opponentSeat(playerId) {
    return [...get("online-opponents").children].find(element => element.dataset.player === playerId);
  }

  async function moveCard(player, card, taken, source, replay) {
    if (motion) return;
    tableShake?.cancel();
    const start = source?.getBoundingClientRect();
    const move = { player, card, taken, arrived: false, animations: [], ...replay };
    motion = move;
    resetSelection();
    render();

    const staged = findCard("table", card.id);
    const animate = !reduceMotion.matches && typeof staged.animate === "function";
    if (animate && start) {
      const end = staged.getBoundingClientRect();
      const x = start.left + (start.width - end.width) / 2 - end.left;
      const y = start.top + (start.height - end.height) / 2 - end.top;
      const scale = start.width / end.width;
      await slide(staged, [
        { transform: `translate(${x}px, ${y}px) scale(${scale})` },
        { transform: "none" }
      ], 360);
    }
    if (motion !== move) return;

    if (!taken.length) {
      // A laid card uses the final tap. Captures include the shuffle leading up to it.
      playRecording(cardRecording, .258, .42);
      if (replay) await new Promise(resolve => setTimeout(resolve, 480));
    } else {
      move.arrived = true;
      render();
      const pause = replay ? 450 : animate ? (player === 1 ? 240 : 470) : 380;
      await new Promise(resolve => setTimeout(resolve, pause));
      if (motion !== move) return;
      playRecording(cardRecording, .042, .42);
      if (animate) {
        const destination = player === 0 ? get("your-pile")
          : replay ? opponentSeat(replay.actorId)?.querySelector(".capture-pile") : get("bot-pile");
        const pile = (destination ?? board).getBoundingClientRect();
        if (player === 1) {
          await gatherComputerCapture(card, taken, pile);
        } else {
          await Promise.all([card, ...taken].map(item => {
            const element = findCard("table", item.id);
            const rect = element.getBoundingClientRect();
            const x = pile.left + pile.width / 2 - rect.left - rect.width / 2;
            const y = pile.top + pile.height / 2 - rect.top - rect.height / 2;
            return slide(element, [
              { transform: "none", opacity: 1 },
              { transform: `translate(${x}px, ${y}px) scale(.32)`, opacity: .15 }
            ], 380);
          }));
        }
      }
    }
    if (motion !== move) return;
    move.animations.forEach(animation => animation.cancel());
    if (replay) motion = null;
    else finishTurn(player, card, taken);
  }

  function scheduleBot(delay = 350) {
    if (online) return;
    if (match.current.turn !== 1 || match.current.result) return;
    botTimer = setTimeout(() => {
      const { card, taken } = computerMove(match.current);
      const source = get("bot").children[match.current.hands[1].indexOf(card)];
      moveCard(1, card, taken, source);
    }, delay);
  }

  function requestRestart(goal) {
    if (!log.length && match.round === 1) {
      newMatch(goal);
      return;
    }
    requestedTarget = goal;
    restart.returnValue = "";
    get("restart-copy").textContent = t(`Start a fresh ${goal}-point match? Your current score will reset.`,
      `Lancer une nouvelle partie en ${goal} points ? Votre score sera remis à zéro.`);
    restart.showModal();
  }

  function onlineCard({ rank, suit }) {
    return deckCards.find(card => card.value === rank && card.suit === suit);
  }

  function onlineSweep(entry) {
    return entry.chkobba.sweep ?? entry.text.endsWith(" scores Chkobba!");
  }

  function describeOnlineMove(entry, room) {
    const player = room.players.find(player => player.id === entry.playerId);
    const name = player?.name ?? t("Player", "Joueur");
    if (!entry.chkobba) return t(entry.text, `${name} a joué.`);
    const { card, taken } = entry.chkobba;
    const played = onlineCard(card);
    const captured = taken.map(onlineCard);
    const description = name + t(" played ", " a joué ") + played.id;
    const capture = captured.length ? t("captured ", "a pris ") + captured.map(item => item.id).join(" + ") : "";
    return [description, capture, takesSevenOfDiamonds(played, captured) && "7ayya", onlineSweep(entry) && "Chkobba!"]
      .filter(Boolean).join(" · ");
  }

  function isOnlineRematch(previous, next) {
    return previous && (previous.room.chkobbaMatch ?? 1) !== (next.room.chkobbaMatch ?? 1);
  }

  async function replayOnlineMoves(previous, next) {
    if (!previous || isOnlineRematch(previous, next) || previous.room.round !== next.room.round) return;
    const history = next.room.history ?? [];
    const lastSeen = previous.room.history?.[0]?.id;
    const boundary = lastSeen ? history.findIndex(entry => entry.id === lastSeen) : history.length;
    if (boundary <= 0) return;
    const moves = history.slice(0, boundary).reverse();
    if (moves.some(entry => entry.chkobba?.round !== next.room.round)) return;
    await roundIntro?.finished;
    for (const entry of moves) {
      const { playerId: actorId, chkobba: { card: recorded, taken: captured, handCount } } = entry;
      const card = onlineCard(recorded);
      const taken = captured.map(onlineCard);
      const round = match.current;
      const actor = next.room.players.find(player => player.id === actorId);
      if (!actor || !card || taken.some(item => !round.table.includes(item))) break;
      const isOwnMove = actorId === next.playerId;
      const seat = isOwnMove ? null : opponentSeat(actorId);
      const source = isOwnMove ? findCard("hand", card.id) : seat?.querySelector(".opponent-cards .back:last-child") ?? seat;
      await moveCard(isOwnMove ? 0 : 1, card, taken, source, { actorId, actorName: actor.name, handCount });
      if (isOwnMove) round.hands[0] = round.hands[0].filter(item => item !== card);
      round.table = taken.length ? round.table.filter(item => !taken.includes(item)) : [...round.table, card];
      log = [describeOnlineMove(entry, next.room), ...log].slice(0, 3);
      const hayya = takesSevenOfDiamonds(card, taken);
      const sweep = onlineSweep(entry);
      if (!hayya && !sweep) {
        previousOnlineSpecial.delete(actorId);
        continue;
      }
      render();
      playRecording(cheerRecording, .08, 2.7, { level: .32, fade: .3 });
      celebrate(isOwnMove ? 0 : 1, hayya, sweep, previousOnlineSpecial.has(actorId), actor.name);
      previousOnlineSpecial.add(actorId);
      // Give the celebration a beat before a queued play replaces it.
      await new Promise(resolve => setTimeout(resolve, 900));
    }
  }

  function applyOnlineTable(next, previous) {
    onlineTable = next;
    const { room, playerId, myTurn } = next;
    const me = room.players.find(player => player.id === playerId);
    const opponents = room.players.filter(player => player.id !== playerId);
    const teamPlay = room.players.length === 4;
    const rivals = teamPlay ? room.players.filter(player => player.team !== me.team) : opponents;
    const roundFinished = room.roundOver || room.phase === "finished";
    const rematch = isOnlineRematch(previous, next);
    const lastResult = room.roundOver && room.roundSummary?.length
      ? { rows: room.roundSummary.map(line => [line]), number: room.round }
      : rematch ? undefined : match?.lastResult;
    match = {
      target: 11, round: room.round, lastResult,
      scores: [me.score ?? 0, Math.max(...rivals.map(player => player.score ?? 0))],
      current: {
        hands: [(me.chkobbaHand ?? []).map(onlineCard), opponents.flatMap(player => player.chkobbaHand ?? [])],
        table: (room.table ?? []).map(onlineCard), deck: room.pile ?? [],
        piles: [me.captured ?? []],
        result: roundFinished, winner: room.phase === "finished" ? ((teamPlay ? room.winningTeam === me.team : room.winner === playerId) ? 0 : 1) : null,
        turn: myTurn ? 0 : 1,
      },
    };
    resetSelection();
    log = (room.history ?? []).slice(0, 3).map(entry => describeOnlineMove(entry, room));
    const openedRound = previous ? rematch || previous.room.round !== room.round : !room.history?.length;
    if (openedRound) {
      previousOnlineSpecial.clear();
      clearTimeout(celebrationTimer);
      celebration.replaceChildren();
      tableShake?.cancel();
      stopCallout();
    }
    if (roundIntro) {
      roundIntro.animations.forEach(animation => animation.cancel());
      roundIntro = null;
      dealLayer.replaceChildren();
    }
    if (!roundFinished && (openedRound || (previous && (room.pile?.length ?? 0) < (previous.room.pile?.length ?? 0)))) {
      showDeal(openedRound);
    } else {
      render();
    }
    if (roundFinished) stopHookah();
    else if (!previous || openedRound) scheduleHookah();
  }

  async function showOnlineUpdates() {
    if (replayingOnline) return;
    replayingOnline = true;
    let refresh = false;
    try {
      while (onlineTable !== latestOnlineTable) {
        const previous = onlineTable;
        const next = latestOnlineTable;
        if (previous?.version === next.version) {
          onlineTable = next;
          refresh ||= previous.busy !== next.busy || previous.error !== next.error;
          continue;
        }
        try {
          await replayOnlineMoves(previous, next);
        } catch (error) {
          // The room snapshot is authoritative even if an animation cannot run.
          console.warn("Could not animate the Chkobba move.", error);
        } finally {
          motion?.animations.forEach(animation => animation.cancel());
          motion = null;
          applyOnlineTable(next, previous);
          refresh = true;
        }
      }
    } finally {
      replayingOnline = false;
      if (refresh && !roundIntro) render();
    }
  }

  function receiveTable(event) {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== "chkobba:table") return;
    const { room, playerId, version, busy, error } = event.data;
    if (!room.players.some(player => player.id === playerId) || version < (latestOnlineTable?.version ?? 0)) return;
    latestOnlineTable = { room, playerId, myTurn: room.players[room.turn]?.id === playerId, isHost: room.hostId === playerId, version, busy, error };
    get("match-rule").textContent = room.players.length === 4
      ? t(
        "Four players form two teams: opposite seats are partners. Captures and scores are pooled, but every hand stays private — even from your partner. Win by reaching at least 11 points with a lead of at least two.",
        "À quatre, les joueurs placés face à face forment une équipe. Les prises et les points sont mis en commun, mais chaque main reste cachée, même au partenaire. Pour gagner, atteignez au moins 11 points avec au moins deux points d’avance.")
      : t(
        "Tied categories award zero points. Leftover cards go to the last player who captured. Win by reaching at least 11 points with a lead of at least two.",
        "Une catégorie à égalité ne rapporte aucun point. Les cartes restantes reviennent au dernier joueur qui a fait une prise. Pour gagner, atteignez au moins 11 points avec au moins deux points d’avance.");
    void showOnlineUpdates();
  }

  if (online) {
    window.addEventListener("pointerdown", unlockSound);
    window.addEventListener("keydown", unlockSound);
    target.hidden = true;
    get("reset").hidden = true;
    get("solo-opponent").hidden = true;
    get("online-opponents").hidden = false;
    get("breakdown").tHead.hidden = true;
    play.disabled = true;
    get("subtitle").textContent = t("The Tunisian card game · Private online table", "Le jeu de cartes tunisien · Table privée en ligne");
    get("status").textContent = t("Loading the private table…", "Chargement de la table privée…");
    get("match-rule").textContent = t(
      "Tied categories award zero points. Leftover cards go to the last player who captured. Win by reaching at least 11 points with a lead of at least two.",
      "Une catégorie à égalité ne rapporte aucun point. Les cartes restantes reviennent au dernier joueur qui a fait une prise. Pour gagner, atteignez au moins 11 points avec au moins deux points d’avance.");
    window.addEventListener("message", receiveTable);
  }

  target.addEventListener("change", () => {
    if (!match) return;
    const goal = Number(target.value);
    target.value = String(match.target);
    requestRestart(goal);
  });
  restart.addEventListener("close", () => {
    if (restart.returnValue === "confirm") newMatch(requestedTarget);
  });
  get("reset").addEventListener("click", () => requestRestart(match.target));
  get("rules-open").addEventListener("click", () => get("rules").showModal());
  shake.addEventListener("click", () => {
    shakePreference = shakeEnabled() ? "off" : "on";
    try { localStorage.setItem("chkobba-shake", shakePreference); } catch {}
    if (!shakeEnabled()) {
      tableShake?.cancel();
      window.navigator?.vibrate?.(0);
    }
    updateShakeButton();
  });
  reduceMotion.addEventListener?.("change", updateShakeButton);
  sound.addEventListener("click", () => {
    soundOn = !soundOn;
    try { localStorage.setItem("chkobba-sound", soundOn ? "on" : "off"); } catch {}
    if (soundOn) {
      unlockSound();
      scheduleHookah();
    } else {
      stopHookah();
      activeSounds.forEach(source => source.stop());
      stopCallout();
    }
    updateSoundButton();
  });
  play.addEventListener("click", () => {
    unlockSound();
    if (online) {
      if (!onlineTable || play.disabled) return;
      const { room, version } = onlineTable;
      const action = room.phase === "finished" ? "rematch" : room.roundOver ? "next_round" : "chkobba_play";
      const payload = action !== "chkobba_play" ? undefined : {
        handIndex: match.current.hands[0].indexOf(selected),
        tableIndexes: selectedIds.map(id => match.current.table.findIndex(card => card.id === id)),
      };
      play.disabled = true;
      window.parent.postMessage({ type: "chkobba:action", version, action, payload }, location.origin);
      return;
    }
    if (!match) {
      newMatch(Number(target.value));
      return;
    }
    const round = match.current;
    if (round.result) {
      if (round.winner === null) nextRound();
      else newMatch(match.target);
    } else if (selected && !play.disabled) {
      const taken = match.current.table.filter(card => selectedIds.includes(card.id));
      moveCard(0, selected, taken, findCard("hand", selected.id));
    }
  });

  updateSoundButton();
  updateShakeButton();
  window.speechSynthesis?.getVoices();
}
