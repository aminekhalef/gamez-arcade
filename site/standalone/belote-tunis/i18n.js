const french = {
  'Language':'Langue', 'Game language':'Langue du jeu',
  'CLASSIC CARD GAME':'JEU DE CARTES CLASSIQUE', 'Rules':'Règles', 'Sound on':'Son activé', 'Sound off':'Son coupé',
  'Toggle sound':'Activer ou couper le son', 'Match score':'Score de la partie', 'ROUND':'MANCHE', 'TRUMP':'ATOUT',
  'Waiting for the deal':'En attente de la donne', 'Your partner':'Votre partenaire', 'Opponent':'Adversaire',
  'You':'Vous', 'Team Nous':'Équipe Nous', 'Team Eux':'Équipe Eux', 'Your hand':'Votre main',
  'DEALING…':'DISTRIBUTION…', 'Close rules':'Fermer les règles', 'QUICK GUIDE':'GUIDE RAPIDE',
  'How to play Belote':'Comment jouer à la belote', 'Take the trump':'Prendre l’atout', 'Win tricks':'Remporter des plis',
  'Card order':'Ordre des cartes', 'Score':'Score',
  'Accept the turned suit or pass. If everyone passes, choose a different suit in the second round.':'Prenez la couleur de la retourne ou passez. Si tout le monde passe, choisissez une autre couleur au second tour.',
  'Follow suit. If you cannot and your partner is not winning, cut with trump and overtrump when possible.':'Fournissez la couleur demandée. Si vous ne pouvez pas et que votre partenaire n’est pas maître, coupez à l’atout et surcoupez si possible.',
  'Trump: J, 9, A, 10, K, Q, 8, 7. Other suits: A, 10, K, Q, J, 9, 8, 7.':'À l’atout : valet, 9, as, 10, roi, dame, 8, 7. Hors atout : as, 10, roi, dame, valet, 9, 8, 7.',
  'The taking team needs at least 82 of 162 card points. King + Queen of trump adds an untouchable 20-point Belote.':'L’équipe preneuse doit obtenir au moins 82 des 162 points de cartes. Le roi et la dame d’atout rapportent 20 points de belote imprenables.',
  'You sit opposite Sami. The first team to 501 wins the match.':'Vous êtes face à Sami, votre partenaire. La première équipe à 501 points remporte la partie.',
  'Partners sit opposite each other. The first team to 501 wins.':'Les partenaires sont face à face. La première équipe à 501 points remporte la partie.',
  'BELOTE TABLE':'TABLE DE BELOTE', 'Belote with company':'Une partie de belote',
  'Partner up at a four-seat table. First team to 501 wins.':'Jouez en équipe à une table de quatre. La première équipe à 501 points gagne.',
  'Play solo':'Jouer en solo', 'You and three computer players':'Vous et trois joueurs virtuels',
  'Play online':'Jouer en ligne', 'Private rooms · friends and bots':'Salles privées · amis et joueurs virtuels',
  'Your name':'Votre nom', 'Create room':'Créer une salle', 'Room code':'Code de la salle', 'Join room':'Rejoindre la salle', 'e.g. Amine':'Ex. : Amine',
  'Copy invite':'Copier l’invitation', 'Leave room':'Quitter la salle', 'Disconnect':'Se déconnecter',
  'Invite link copied.':'Lien d’invitation copié.', 'Open seat':'Place libre', 'Joined':'Présent', 'Bot fills at start':'Joueur virtuel au démarrage',
  'PRIVATE ONLINE TABLE':'TABLE PRIVÉE EN LIGNE',
  'Partners sit opposite: seats 1 + 3, seats 2 + 4.':'Partenaires face à face : places 1 + 3, places 2 + 4.',
  'Start match':'Lancer la partie', 'Waiting for the host to start…':'En attendant que l’hôte lance la partie…',
  'Choose trump':'Choisissez l’atout', 'Choose the trump':'Choisissez l’atout', 'Choose the trump.':'Choisissez l’atout.',
  'ROUND COMPLETE':'MANCHE TERMINÉE', 'MATCH COMPLETE':'PARTIE TERMINÉE', 'RESOLVING TRICK':'RÉSOLUTION DU PLI', 'YOUR TURN':'À VOUS DE JOUER',
  'Take the turned suit?':'Prendre la couleur de la retourne ?', 'Choose another suit':'Choisissez une autre couleur',
  'Pass':'Passer', 'Play again':'Rejouer', 'Next deal':'Donne suivante', 'Waiting for the host…':'En attendant l’hôte…',
  'Back to modes':'Retour aux modes', 'Connecting…':'Connexion…', 'Reconnecting…':'Reconnexion…',
  'Enter your name.':'Saisissez votre nom.', 'Enter a six-character room code.':'Saisissez un code de salle à six caractères.',
  'THE TURNED CARD':'LA RETOURNE', 'FIRST ROUND':'PREMIER TOUR', 'SECOND ROUND':'SECOND TOUR',
  'PLAY THE HAND':'JOUEZ VOTRE MAIN', 'Follow suit · cut when required':'Fournissez la couleur · coupez si nécessaire',
  'All pass — new deal':'Tout le monde passe — nouvelle donne', 'Capot!':'Capot !',
  'Contract made.':'Contrat rempli.', 'Dedans — the contract falls.':'Dedans — le contrat est chuté.',
  'Room server unavailable. Check your connection and retry.':'Serveur de salles indisponible. Vérifiez votre connexion et réessayez.',
  'Room request failed.':'La demande a échoué.', 'Room not found.':'Salle introuvable.', 'Room access denied.':'Accès à la salle refusé.',
  'That code belongs to a different game.':'Ce code correspond à un autre jeu.', 'This room has already started.':'La partie a déjà commencé.',
  'This room is full (maximum 4 players).':'La salle est complète (4 joueurs maximum).', 'That player is already in this room.':'Vous êtes déjà dans cette salle.',
  'The table changed. Try your move again.':'La table a changé. Réessayez votre coup.', 'Only the host can start.':'Seul l’hôte peut lancer la partie.',
  'The match has already started.':'La partie a déjà commencé.', 'Cannot start this match now.':'Impossible de lancer la partie maintenant.',
  'The match is not in progress.':'Aucune partie n’est en cours.', 'Only the host can deal after the round.':'Seul l’hôte peut distribuer après la manche.',
  'It is not your turn.':'Ce n’est pas votre tour.', 'Choose a legal trump suit.':'Choisissez une couleur d’atout autorisée.',
  'Follow suit and trump obligations. Choose a legal card.':'Respectez la couleur demandée et les obligations d’atout. Choisissez une carte autorisée.',
  'This action is not available.':'Cette action n’est pas disponible.',
};
const actor = name => name === 'You' || name === 'YOU' ? 'Vous' : name.replace(/^Bot (\d+)$/i,'Joueur virtuel $1');
export function translate(value, language='en') {
  if(language!=='fr'||typeof value!=='string') return value;
  const s=value.trim();
  let result=french[s];
  if(result===undefined) {
    const patterns=[
      [/^ROOM (.+)$/,m=>`SALLE ${m[1]}`],
      [/^Seat (\d+) · Team (Nous|Eux)$/,m=>`Place ${m[1]} · Équipe ${m[2]}`],
      [/^Share code (.+)$/,m=>`Partagez le code ${m[1]}`],
      [/^(\d+) cards$/,m=>`${m[1]} cartes`],
      [/^(\d+)\/4 players joined\. Share the room code; bots fill open seats\.$/,m=>`${m[1]}/4 joueurs présents. Partagez le code ; les joueurs virtuels occupent les places libres.`],
      [/^(.+)'S TURN$/,m=>`AU TOUR DE ${actor(m[1])}`],
      [/^(.+) TO BID$/,m=>`${actor(m[1])} DOIT CHOISIR L’ATOUT`],
      [/^Take ([♠♥♦♣]) as trump\?$/,m=>`Prendre ${m[1]} à l’atout ?`],
      [/^Take ([♠♥♦♣])$/,m=>`Prendre ${m[1]}`],
      [/^(.+) is thinking…$/,m=>`${actor(m[1])} réfléchit…`],
      [/^(.+) takes ([♠♥♦♣])\.?$/,m=>`${actor(m[1])} prend ${m[2]}.`],
      [/^(.+) took ([♠♥♦♣])(?: for Team (Nous|Eux))?$/,m=>`${actor(m[1])} a pris ${m[2]}${m[3]?` pour l’équipe ${m[3]}`:''}`],
      [/^(.+) passes\.?$/,m=>`${actor(m[1])} passe.`],
      [/^(.+) has Belote–Rebelote!$/,m=>`${actor(m[1])} a la belote–rebelote !`],
      [/^(.+) wins the trick(?: · (\d+) pts|\.)$/,m=>`${actor(m[1])} remporte le pli${m[2]?` · ${m[2]} pts`:'.'}`],
      [/^Team (Nous|Eux) wins! (.*)$/,m=>`L’équipe ${m[1]} gagne ! ${translate(m[2],language)}`],
      [/^Capot! Team (Nous|Eux) sweeps every trick\.$/,m=>`Capot ! L’équipe ${m[1]} remporte tous les plis.`],
      [/^Dedans! (.+)'s contract falls\.$/,m=>`Dedans ! ${actor(m[1])} chute son contrat.`],
      [/^Contract made by Team (Nous|Eux)\.$/,m=>`Contrat rempli par l’équipe ${m[1]}.`],
      [/^(.+) (Nous \+\d+ · Eux \+\d+)$/,m=>`${translate(m[1],language)} ${m[2]}`],
      [/^(.+) Reconnecting…$/,m=>`${translate(m[1],language)} Reconnexion…`],
      [/^([A-Z0-9]+)(?: of)? ([♠♥♦♣])$/,m=>`${({J:'Valet',Q:'Dame',K:'Roi',A:'As'})[m[1]]||m[1]} de ${({ '♠':'pique','♥':'cœur','♦':'carreau','♣':'trèfle' })[m[2]]}`],
      [/^Bot (\d+)$/,m=>`Joueur virtuel ${m[1]}`],
    ];
    for(const [pattern,format] of patterns){const match=s.match(pattern);if(match){result=format(match);break;}}
  }
  return result===undefined?value:value.replace(s,()=>result);
}
// Translate at render boundaries; preserve nodes, event handlers, inputs and names.
export function localize(root, language) {
  if(language!=='fr') return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())) {
    if(node.parentElement?.closest('script,style,[data-player-name]')) continue;
    node.nodeValue=translate(node.nodeValue,language);
  }
  root.querySelectorAll('[aria-label],[title],[placeholder]').forEach(el=>{
    for(const attribute of ['aria-label','title','placeholder']) if(el.hasAttribute(attribute)) el.setAttribute(attribute,translate(el.getAttribute(attribute),language));
  });
}
