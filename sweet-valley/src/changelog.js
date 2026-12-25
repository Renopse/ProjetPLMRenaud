// ===== Journal des versions (le plus récent en premier) =====
const CHANGELOG = [
  { v: '1.21', d: '25/12/2026', items: [
    'Nouveaux items, plus logiques et faciles à distinguer : Pomme 🍎 (rouge), Renard 🦊 (orange), Tournesol 🌻 (jaune), Trèfle 🍀 (vert), Papillon 🦋 (bleu). Ils remplacent Champignon, Pomme, Citrouille, Ruche et Cristal, aux mêmes places sur les tuiles.',
    'Rivières redessinées : berges douces et reflets d’eau, au lieu du trait central qui les faisait ressembler à des routes.',
    'Autant de rivières que de chemins : 10 tuiles « chemin » deviennent des tuiles « rivière » (53 rivières, 52 chemins sur les 125 tuiles dessinées), et les tuiles créées en plus gardent cet équilibre (60 / 60 sur 151 tuiles).',
    'Les deux tuiles bonus +15 (plus long chemin, plus longue rivière) passent sur fond noir.',
    'Objectifs : « votre plus long chemin » / « votre plus longue rivière », pour lever le doute sur la rivière qui compte.',
    'Toutes les icônes d’objectifs sont redessinées : terrain, item, chemin, rivière et nombre sont représentés précisément.',
    'Un objectif qui demande un item n’est plus imprimé sur une tuile qui porte déjà 2 fois cet item de l’autre côté.',
    'Nouveaux objectifs (Loïc) : +20 si 20 items ou plus ; +4 par tuile avec au moins 2 fois un item ; +3 par tuile à item voisine d’une tuile au même item ; +12 si 4 tuiles voisines portent le même item (pour chacun des 5 items).'
  ] },
  { v: '1.20', d: '18/12/2026', items: [
    'Tuiles : bord noir plus épais sur toutes les tuiles, liseré rouge autour des objectifs et des tuiles bonus, tuiles tour carrées (comme sur la planche à imprimer).',
    'Les bonus +15 du plus long chemin et de la plus longue rivière sont représentés par une tuile posée dans la Vallée qui les détient, avec la longueur atteinte. Elle change de Vallée quand une autre fait plus long.',
    'Nouveaux objectifs « Le moins de tuiles Montagne / Plaine / Lande / Forêt » (+10 si la Vallée en a le moins de toutes les Vallées, égalité comprise). Ils sont à 0 par défaut : réglez leur nombre dans le choix des objectifs.',
    'Objectifs « par tuile du plus long chemin » et « par tuile de la plus longue rivière » : +2 par tuile au lieu de +3.',
    'Correction : les items d’une tuile tournée pouvaient ne plus s’afficher sur certains navigateurs.'
  ] },
  { v: '1.19', d: '18/12/2026', items: [
    'Jeu en ligne : si la connexion directe avec l’hôte n’aboutit pas en 8 secondes (réseaux qui la bloquent), le jeu passe automatiquement par un relais de messagerie public, sans rien à régler. Le message de connexion indique « via le relais ».',
    'Jeu en ligne plus fluide : l’hôte n’envoie plus que ce qui change (les objectifs des tuiles une seule fois, l’historique et le journal réduits), et regroupe les coups de bots enchaînés en un seul envoi.'
  ] },
  { v: '1.18', d: '18/12/2026', items: [
    'Rejoindre une partie en ligne : connexion plus robuste (serveurs de relais supplémentaires quand les réseaux bloquent la liaison directe), nouvelles tentatives automatiques, et messages étape par étape qui expliquent ce qui bloque, avec un bouton « Réessayer ».',
    'L’hôte se reconnecte tout seul au serveur de rendez-vous s’il perd la liaison (veille, changement de réseau).'
  ] },
  { v: '1.17', d: '15/12/2026', items: [
    'En haut de l’écran, les 8 tuiles tour remplacent « Tour N / 8 » : même dessin que sur la planche à imprimer (le soleil se lève au tour 1 et se couche au tour 8), la tuile du tour en cours en grand, les tours passés estompés.'
  ] },
  { v: '1.16', d: '15/12/2026', items: [
    'Le bonus du plus long chemin et celui de la plus longue rivière passent à +15 (au lieu de +5) : toujours pour la première Vallée qui atteint 5 tuiles, puis pour celle qui fait strictement mieux.'
  ] },
  { v: '1.15', d: '15/12/2026', items: [
    'Objectifs repris de l’onglet « Objectifs » du tableau des auteurs, avec leurs points et leur nombre de tuiles. Avant la partie, on peut changer le nombre de tuiles de chaque objectif (0 pour l’enlever).',
    'Le paquet compte autant de tuiles que le total (151 par défaut) : au-delà de 125, des tuiles paysage sont créées en reprenant des faces existantes, choisies pour garder les items équilibrés ; en dessous, des tuiles sont retirées.',
    'Changements d’objectifs : +5 (au lieu de +6) par tuile avec 4 items ou plus ; +3 par groupe de 3 tuiles ou plus du même terrain (chaque zone compte une fois) ; motifs 2 Plaines + 2 Montagnes et 2 Landes + 2 Forêts ; « Aucun item » pour le Champignon, la Pomme et la Citrouille ; « Écart de 8 ou plus entre 2 tuiles » (+15) ; « Grande traversée » (rivière) et « Grande vadrouille » (chemin) à +15 ; « 6 items et 6 tuiles » sur 10 combinaisons précises.',
    'Les objectifs absents du tableau sont retirés (par item sur un terrain, autant de rivières que de chemins, au plus 4 de large, +1 par item, +2 par objectif posé, 20 tuiles ou plus).'
  ] },
  { v: '1.14', d: '07/12/2026', items: [
    'Bots plus variés en début de partie : ils posent moins systématiquement un objectif aux tours 1 et 2. Chaque bot a son tempérament, tiré au hasard à chaque partie : certains commencent volontiers par un objectif, d’autres dessinent d’abord la Vallée.',
    'Un bot qui partage une Vallée avec un joueur humain ne pose plus aucune tuile, dans aucune de ses Vallées, avant que l’humain ait joué dans leur Vallée commune.',
    'Bouton « ✓ Valider et finir le tour » : le tour ne se termine plus tant que vous n’avez pas validé les coups des bots dans vos Vallées. Vous pouvez d’abord les annuler ou suggérer une autre tuile.',
    'Les bots surestimaient l’objectif « +8 par tuile entourée » : leur estimation est corrigée.'
  ] },
  { v: '1.13', d: '06/12/2026', items: [
    'Quand un bot vient de jouer dans une Vallée que vous partagez, un bouton « 👁 Voir la main » montre les tuiles qu’il avait en main.',
    'Vous pouvez lui suggérer une autre tuile, côté paysage ou objectif. Il reste libre : il accepte si elle vaut à peu près son coup, sinon il donne en une phrase la raison de son refus.'
  ] },
  { v: '1.12', d: '06/12/2026', items: [
    'Tuile bonus : on n’est plus obligé de la poser. Un bouton « Défausser la tuile bonus » apparaît sous la tuile.',
    'Objectif de largeur : « au plus 4 tuiles de large » (au lieu de 5), toujours +10.',
    'Un bot ne joue plus dans une Vallée tant que vous y avez une tuile bonus à poser ou à défausser.',
    'Annuler le coup d’un bot : il ne rejoue plus aussitôt le même coup, et vous avez le temps d’annuler quand il joue en dernier (bouton « Terminer le tour »). L’annulation reste possible si vous annulez d’abord votre propre coup.',
    'La règle intégrée passe en version 1.6.'
  ] },
  { v: '1.11', d: '05/12/2026', items: [
    '« +2 par objectif posé » est retiré du tableau des auteurs : il est décoché par défaut (on peut encore le cocher). La sélection d’objectifs revient à la liste du tableau (20 types).'
  ] },
  { v: '1.10', d: '05/12/2026', items: [
    'Tuile bonus : dans une Vallée partagée avec un bot, quand le bot forme un groupe de 3 tuiles du même terrain, c’est vous qui posez la tuile bonus (elle arrive dans votre main, côté paysage).'
  ] },
  { v: '1.9', d: '05/12/2026', items: [
    'Consignes aux bots : dans une Vallée partagée avec un bot, un menu « 💬 Consigne » permet de lui demander par exemple d’allonger la rivière, de faire des groupes de 3, d’éviter un item, de garder la Vallée compacte…',
    'Bouton « ↶ Annuler mon dernier coup » : on peut annuler ses propres coups du tour, l’un après l’autre, tant que personne n’a joué après dans la même Vallée.',
    'Bots plus cohérents : ils évitent de poser un objectif qui contredit un objectif déjà posé (ex. « sans rivière ni chemin » et « plus long chemin »).',
    'Bots plus prévoyants : ils préparent la Vallée aux objectifs qui pourront arriver plus tard dans la partie.'
  ] },
  { v: '1.8', d: '04/12/2026', items: [
    'Rééquilibrage d’après le tableau des auteurs : +3 (au lieu de +4) par groupe de 3 tuiles du même terrain, +10 (au lieu de +7) si aucun item d’un type, +10 (au lieu de +7) si aucune tuile d’un terrain, +3 (au lieu de +2) par tuile sans rivière ni chemin, +2 (au lieu de +3) par tuile avec 2 fois le même item, Grand voyage +15 (au lieu de +8).'
  ] },
  { v: '1.7', d: '04/12/2026', items: [
    'Objectifs mis à jour d’après le tableau des auteurs : +3 (au lieu de +4) par tuile avec 2 fois le même item, +6 (au lieu de +3) par tuile avec 4 items ou plus, +8 (au lieu de +5) par tuile entourée, +2 (au lieu de +3) par objectif posé.',
    'L’objectif de largeur maximale ne compte plus que la version « au plus 5 tuiles de large ».',
    'Retirés du tableau, donc décochés par défaut (on peut encore les cocher) : +4 par item sur un terrain, +10 si 20 tuiles ou plus, +5 par tuile d’un terrain avec chemin, +5 par tuile d’un terrain avec rivière.',
    'La sélection d’objectifs revient à la liste du tableau.'
  ] },
  { v: '1.6', d: '04/12/2026', items: [
    '2 nouveaux objectifs à l’essai : +10 si la Vallée fait 8 tuiles de large ou plus, et +10 si elle fait au plus 5 tuiles de large (ou au plus 6, selon la face). La largeur est la plus grande étendue d’un bord à l’autre de la Vallée, en tuiles, dans n’importe quelle direction.'
  ] },
  { v: '1.5', d: '04/12/2026', items: [
    'Nouveau bouton « 📝 Nouveautés » : le détail de chaque version du jeu.'
  ] },
  { v: '1.4', d: '03/12/2026', items: [
    'Choix des objectifs au lancement de la partie : on coche les types voulus, les 125 faces objectif sont réparties à parts égales entre eux (et entre leurs variantes d’items et de terrains).',
    '9 nouveaux objectifs à l’essai : +5 par tuile entourée, +3 par objectif posé, +10 si autant de rivières que de chemins, +1 par item sur un terrain, Grand voyage (+8), +10 si 20 tuiles ou plus, +5 par tuile d’un terrain avec chemin, +5 par tuile d’un terrain avec rivière, +20 si tous les items et tous les terrains.',
    'Bots plus réfléchis : ils visent ce que les objectifs déjà posés demandent (seuils, motifs, chemins…) et choisissent ensemble quelle tuile mettre dans chaque Vallée.',
    'La règle intégrée décrit les nouveaux objectifs.'
  ] },
  { v: '1.3', d: '26/11/2026', items: [
    'Items des tuiles paysage rééquilibrés : 42 exemplaires de chaque item, 10 ou 11 de chaque item sur chaque terrain, 5 tuiles avec 2 fois le même item et 1 tuile avec 3 fois le même item pour chaque item.'
  ] },
  { v: '1.2', d: '24/11/2026', items: [
    'Le bouton « 💬 Instructions pour Claude » envoie les messages dans un tableau Google.',
    'Petit cœur en haut à droite de toutes les pages.'
  ] },
  { v: '1.1', d: '24/11/2026', items: [
    'Points de base : 1 point par tuile du plus long chemin et de la plus longue rivière, pour chaque Vallée.',
    'Bonus +5 pour le plus long chemin et pour la plus longue rivière (5 tuiles ou plus, le bonus passe à la Vallée qui fait mieux).',
    'Compteurs d’items, de terrains, de chemins, de rivières et de ponts sous chaque Vallée.',
    'Objectifs réussis entourés en vert (✓), avec leur avancement (ex. 4/6).',
    'On peut annuler le dernier coup d’un bot dans une Vallée partagée en cliquant sur sa tuile (↶) : il attend alors qu’on ait joué.',
    'Bouton « 💬 Instructions pour Claude ».',
    'Les bots visent davantage les groupes de 3 tuiles du même terrain.'
  ] },
  { v: '1.0', d: '24/11/2026', items: [
    'Première version en ligne : parties contre des bots (2 à 6 joueurs, variante 2 joueurs comprise) ou entre amis avec un code de partie, discussion, règle intégrée.'
  ] }
];
const VERSION = CHANGELOG[0].v;
