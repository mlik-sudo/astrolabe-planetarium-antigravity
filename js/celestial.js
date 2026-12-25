// ============================================================================
// CELESTIAL BODIES (18 astres & sondes) — PHOTOREALISTIC TRANSPARENT PNG ASSETS
// + 7 COMPLETE 5-STEP GUIDED MEDITATIONS (verbatim Mars & Pluto + 5 rich worlds)
// ============================================================================

export const CELESTIAL_BODIES = [
  {
    id: 'mars',
    name: 'Mars',
    category: 'Planète tellurique',
    color: '#d96b43',
    accent: '#8ec5ff',
    radiusScale: 1.0,
    distance: '227,9 M km',
    gravity: '38 % de la Terre (3,72 m/s²)',
    dayLength: '24 h 39 (1 sol)',
    summary: 'Monde d’oxyde de fer, de canyons géants et de crépuscules bleus où la fine atmosphère absorbe vite les sons aigus.',
    bridge: 'Pont programmation · Évoquez le ciel crépusculaire bleu de Mars et la gravité à 38 % lors de « La Grande aventure du Système solaire ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / MRO & Viking',
    image: './assets/planets/mars.png'
  },
  {
    id: 'terre',
    name: 'Terre',
    category: 'Planète tellurique',
    color: '#4da3ff',
    accent: '#7de0a8',
    radiusScale: 1.04,
    distance: '149,6 M km (1 UA)',
    gravity: '100 % (9,81 m/s²)',
    dayLength: '23 h 56 min 04 s',
    summary: 'Oasis bleue protégée par une magnétosphère vivante, seule planète connue où l’eau coexiste sous trois états.',
    bridge: 'Pont programmation · Point de départ de « De la Terre aux étoiles » : notre atmosphère respirable est aussi fine qu’un vernis sur un globe.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Blue Marble (DSCOVR)',
    image: './assets/planets/terre.png'
  },
  {
    id: 'lune',
    name: 'Lune',
    category: 'Satellite naturel',
    color: '#cfd6e3',
    accent: '#a9b5cc',
    radiusScale: 0.92,
    distance: '384 400 km de la Terre',
    gravity: '16,5 % de la Terre',
    dayLength: '27,3 jours terrestres',
    summary: 'Gardienne silencieuse des marées et de la stabilité axiale de la Terre, couverte de mers basaltiques et de régolithe.',
    bridge: 'Pont programmation · Rappelez aux familles dans « Polaris » que la Lune nous montre toujours la même face par rotation synchrone.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Lunar Reconnaissance Orbiter',
    image: './assets/planets/lune.png'
  },
  {
    id: 'saturne',
    name: 'Saturne',
    category: 'Géante gazeuse',
    color: '#e5c687',
    accent: '#f7e5ba',
    radiusScale: 1.24,
    hasRings: true,
    distance: '1,43 milliard km',
    gravity: '106 % (sommet des nuages)',
    dayLength: '10 h 33',
    summary: 'Célèbre pour ses anneaux de glace d’eau ultra-fins (souvent moins de 30 mètres d’épaisseur) et sa densité inférieure à celle de l’eau.',
    bridge: 'Pont programmation · Dans « La Grande aventure du Système solaire », les anneaux semblent massifs mais ressemblent à une feuille de papier à l’échelle.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / ESA / ASI Cassini',
    image: './assets/planets/saturne.png'
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    category: 'Géante gazeuse',
    color: '#d9a477',
    accent: '#e87952',
    radiusScale: 1.12,
    distance: '778,5 M km',
    gravity: '253 % (sommet des nuages)',
    dayLength: '9 h 55',
    summary: 'Plus vaste planète du Système solaire, sculptée de bandes nuageuses rapides et de la Grande Tache rouge.',
    bridge: 'Pont programmation · Bouclier gravitationnel évoqué dans « Rencontres dans la Voie lactée » et « La Grande aventure du Système solaire ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Juno & Hubble',
    image: './assets/planets/jupiter.png'
  },
  {
    id: 'soleil',
    name: 'Soleil',
    category: 'Étoile naine jaune (G2V)',
    color: '#ffbe4d',
    accent: '#fff0b3',
    radiusScale: 1.14,
    distance: '0 km (centre)',
    gravity: '27,9× la Terre',
    dayLength: '~25 jours à l’équateur',
    summary: 'Cœur thermonucléaire qui rassemble 99,86 % de la masse du Système solaire et convertit 600 millions de tonnes d’hydrogène par seconde.',
    bridge: 'Pont programmation · Sa lumière met 8 min 20 s à nous parvenir — lien direct avec « De la Terre aux étoiles ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Solar Dynamics Observatory',
    image: './assets/planets/soleil.png'
  },
  {
    id: 'pluton',
    name: 'Pluton',
    category: 'Planète naine (ceinture de Kuiper)',
    color: '#c9b3a3',
    accent: '#8dc6ff',
    radiusScale: 0.94,
    distance: '5,9 milliards km',
    gravity: '6 % de la Terre',
    dayLength: '6,4 jours terrestres',
    summary: 'Monde lointain au cœur de glace d’azote (Tombaugh Regio), entouré d’une fine brume bleue photographiée à contre-jour.',
    bridge: 'Pont programmation · Lien poétique avec « Les frontières de l’infini » : à 5 h 30 lumière du Soleil, midi ressemble à notre crépuscule.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / JHUAPL / SwRI New Horizons',
    image: './assets/planets/pluton.png'
  },
  {
    id: 'venus',
    name: 'Vénus',
    category: 'Planète tellurique',
    color: '#e5c17b',
    accent: '#f5dfa8',
    radiusScale: 1.0,
    distance: '108,2 M km',
    gravity: '90 % de la Terre',
    dayLength: '243 jours (rétrograde)',
    summary: 'Jumelle de la Terre par la taille, enveloppée d’une épaisse couverture nuageuse où le Soleil se lève à l’ouest.',
    bridge: 'Pont programmation · Exemple clé d’effet de serre extrême dans « La Grande aventure du Système solaire ».',
    credit: 'Visuel photoréaliste haute définition · inspiré JAXA Akatsuki & ESA Venus Express',
    image: './assets/planets/venus.png'
  },
  {
    id: 'mercure',
    name: 'Mercure',
    category: 'Planète tellurique',
    color: '#a8a29c',
    accent: '#d4cec8',
    radiusScale: 0.9,
    distance: '57,9 M km',
    gravity: '38 % de la Terre',
    dayLength: '58,6 jours terrestres',
    summary: 'Planète la plus proche du Soleil, constellée de cratères et dotée d’un noyau métallique géant.',
    bridge: 'Pont programmation · Même gravité de surface que Mars (38 %), mais des écarts de température de plus de 600 °C.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA MESSENGER',
    image: './assets/planets/mercure.png'
  },
  {
    id: 'uranus',
    name: 'Uranus',
    category: 'Géante de glaces',
    color: '#88d9e6',
    accent: '#c2f2fa',
    radiusScale: 1.08,
    hasRings: true,
    distance: '2,87 milliards km',
    gravity: '89 % (sommet des nuages)',
    dayLength: '17 h 14',
    summary: 'Géante bleu-cyan inclinée à 98°, qui semble rouler sur son orbite avec des saisons longues de 21 ans.',
    bridge: 'Pont programmation · Mentionnez son inclinaison extrême dans « Polaris » lorsque les enfants découvrent les saisons.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Voyager 2 & JWST',
    image: './assets/planets/uranus.png'
  },
  {
    id: 'neptune',
    name: 'Neptune',
    category: 'Géante de glaces',
    color: '#4c7dff',
    accent: '#8db4ff',
    radiusScale: 1.04,
    distance: '4,5 milliards km',
    gravity: '114 % (sommet des nuages)',
    dayLength: '16 h 06',
    summary: 'Planète balayée par les vents les plus rapides du Système solaire (jusqu’à 2 100 km/h), découverte par le calcul avant le télescope.',
    bridge: 'Pont programmation · Parfait pour illustrer la puissance des mathématiques et de l’astronomie dans « De la Terre aux étoiles ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Voyager 2 & Hubble',
    image: './assets/planets/neptune.png'
  },
  {
    id: 'titan',
    name: 'Titan',
    category: 'Lune de Saturne',
    color: '#df9d4b',
    accent: '#f5c782',
    radiusScale: 0.94,
    distance: '1,43 milliard km',
    gravity: '14 % de la Terre',
    dayLength: '15,9 jours terrestres',
    summary: 'Seule lune pourvue d’une atmosphère dense et de lacs liquides… faits de méthane et d’éthane glacés.',
    bridge: 'Pont programmation · Évoquez ses pluies de méthane dans « La Grande aventure du Système solaire ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / ESA Cassini-Huygens',
    image: './assets/planets/titan.png'
  },
  {
    id: 'europe',
    name: 'Europe',
    category: 'Lune de Jupiter',
    color: '#d8cfb8',
    accent: '#a2c7e5',
    radiusScale: 0.92,
    distance: '778,5 M km',
    gravity: '13,4 % de la Terre',
    dayLength: '3,55 jours terrestres',
    summary: 'Croûte de glace striée de fractures rougeâtres dissimulant un vaste océan global d’eau salée.',
    bridge: 'Pont programmation · Cible majeure de la recherche de vie extraterrestre à mentionner après « De la Terre aux étoiles ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Galileo & Europa Clipper',
    image: './assets/planets/europe.png'
  },
  {
    id: 'encelade',
    name: 'Encelade',
    category: 'Lune de Saturne',
    color: '#e6f1ff',
    accent: '#9bd2ff',
    radiusScale: 0.9,
    distance: '1,43 milliard km',
    gravity: '1,1 % de la Terre',
    dayLength: '1,37 jour terrestre',
    summary: 'Petite perle de glace qui projette des geysers d’eau vers l’espace et alimente l’anneau E de Saturne.',
    bridge: 'Pont programmation · L’un des astres les plus brillants du Système solaire : il réfléchit presque 100 % de la lumière solaire.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / ESA Cassini',
    image: './assets/planets/encelade.png'
  },
  {
    id: 'io',
    name: 'Io',
    category: 'Lune de Jupiter',
    color: '#e5c94c',
    accent: '#d96b38',
    radiusScale: 0.92,
    distance: '778,5 M km',
    gravity: '18,3 % de la Terre',
    dayLength: '1,77 jour terrestre',
    summary: 'Monde le plus volcanique du Système solaire, malaxé par les forces de marée géantes de Jupiter.',
    bridge: 'Pont programmation · Plus de 400 volcans actifs qui repeignent sans cesse sa surface de soufre jaune et ocre.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Galileo & Juno',
    image: './assets/planets/io.png'
  },
  {
    id: 'ceres',
    name: 'Cérès',
    category: 'Planète naine (ceinture principale)',
    color: '#9ca3ad',
    accent: '#d9e5f5',
    radiusScale: 0.9,
    distance: '414 M km',
    gravity: '2,9 % de la Terre',
    dayLength: '9 h 04',
    summary: 'Plus grand objet entre Mars et Jupiter, célèbre pour les dépôts de sels brillants du cratère Occator.',
    bridge: 'Pont programmation · Relais discret entre les planètes rocheuses et les géantes gazeuses.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA Dawn',
    image: './assets/planets/ceres.png'
  },
  {
    id: 'voyager1',
    name: 'Voyager 1',
    category: 'Sonde interstellaire',
    color: '#d9b86c',
    accent: '#86c5ff',
    radiusScale: 1.06,
    isProbe: true,
    distance: '> 25 milliards km',
    gravity: 'Microgravité interstellaire',
    dayLength: 'Lancée en 1977',
    summary: 'Objet humain le plus lointain, porteur du Disque d’or et auteur de la célèbre photo « Un point bleu pâle ».',
    bridge: 'Pont programmation · Lien naturel avec « Les frontières de l’infini » : son signal met plus de 23 heures à atteindre la Terre.',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / JPL Voyager',
    image: './assets/planets/voyager1.png'
  },
  {
    id: 'jwst',
    name: 'James-Webb',
    category: 'Télescope spatial infrarouge',
    color: '#f2c45a',
    accent: '#9cc4ff',
    radiusScale: 1.08,
    isProbe: true,
    distance: '1,5 M km (point L2)',
    gravity: 'Orbite de halo L2',
    dayLength: 'En service depuis 2022',
    summary: 'Miroir de 18 segments hexagonaux plaqués or qui scrutent les premières galaxies et les atmosphères d’exoplanètes.',
    bridge: 'Pont programmation · Complément direct de « Rencontres dans la Voie lactée » et « Les frontières de l’infini ».',
    credit: 'Visuel photoréaliste haute définition · inspiré NASA / ESA / ASC (CSA)',
    image: './assets/planets/jwst.png'
  }
];

export const CELESTIAL_MAP = Object.fromEntries(CELESTIAL_BODIES.map((b) => [b.id, b]));

export const SPECIAL_PLANET_IMAGES = {
  marsBlueHalo: './assets/planets/mars_blue_sunset.png',
  plutoBacklit: './assets/planets/pluto_blue_haze.png'
};

export const DEFAULT_ASTRE_POOL = [
  'terre', 'mars', 'saturne', 'jupiter', 'pluton', 'lune',
  'venus', 'neptune', 'uranus', 'titan', 'europe', 'soleil',
  'encelade', 'io', 'mercure', 'ceres', 'voyager1', 'jwst'
];

export function getPlanetImageUrl(bodyId, specialEffect = null) {
  if (specialEffect && SPECIAL_PLANET_IMAGES[specialEffect]) {
    return SPECIAL_PLANET_IMAGES[specialEffect];
  }
  const body = CELESTIAL_MAP[bodyId] || CELESTIAL_MAP.terre;
  return body.image;
}

// ============================================================================
// 10 COMPLETE 5-STEP GUIDED MEDITATIONS (body + science + cultural memory)
// - 8 Worlds of Ancient Memory (naked eye) + 2 Telescopic Worlds (modern gaze)
// - Verbatim Mars, Pluto, Terre, Lune, Saturne, Jupiter, Soleil synced to Tova
// ============================================================================

export const MEDITATIONS = [
  {
    id: 'mars',
    name: 'Mars',
    featured: true,
    era: 'Mémoire ancienne',
    defaultRhythm: '4-6',
    culturalWink: 'Nergal · Mangala · Huǒxīng · Mars & Marc Aurèle — Du feu au silence minéral',
    culturalNote: 'Éclat rouge lié au feu et à la protection — Nergal à Babylone, Mangala en Inde, « étoile de feu » en Chine, et Mars à Rome, dont le jeune Marc Aurèle servit le culte.',
    subtitle: 'Mars — Légèreté, fer des étoiles et crépuscule bleu',
    droneHz: 110,
    steps: [
      {
        title: 'Gravité à 38 % — S’alléger',
        text: `Là où les anciens projetaient le feu et le dieu de la guerre, il ne reste ici qu’un vaste calme minéral.
Portez maintenant votre attention sur le contact de votre corps avec le sol ou le coussin. Sentez la gravité qui vous maintient ici.
Peu à peu, imaginez que cette attraction diminue doucement, comme si vous vous trouviez sur la planète rouge, où la gravité ne représente que 38 % de celle de la Terre. Votre corps reste parfaitement stable et ancré, mais il devient presque trois fois plus léger.
Sentez vos épaules s’abaisser, libérées de leur charge.
Votre mâchoire se desserre.
Votre front se lisse.
Même vos pensées semblent perdre leur lourdeur habituelle. Elles ne pèsent plus sur vous ; elles flottent doucement, sans effort.`,
        fact: 'Sur Mars, la gravité de surface (3,72 m/s²) ne représente que 38 % de celle de la Terre : votre corps y pèse presque trois fois moins.'
      },
      {
        title: 'Atmosphère fine — Amortir le bruit',
        text: `Autour de vous, visualisez un vaste paysage minéral, calme et ouvert. L’atmosphère y est très fine, cent fois moins dense que sur Terre. Dans cet air subtil, les sons ne portent pas loin : les bruits aigus s’amortissent presque aussitôt, absorbés par l’espace.
Observez votre propre mental de la même manière. Si des pensées agitées, des soucis ou des phrases rapides apparaissent, ne cherchez pas à les bloquer. Laissez-les simplement se heurter à cette atmosphère fine. Regardez le « bruit aigu » du stress perdre de sa force, ralentir, puis s’éteindre à quelques pas de vous. Il ne reste que le souffle et un silence vaste, profond, accueillant.`,
        fact: 'La pression atmosphérique martienne est cent fois inférieure à celle de la Terre : les fréquences aiguës y sont absorbées presque instantanément.'
      },
      {
        title: 'Le fer des étoiles — Parenté silencieuse',
        text: `Dans ce silence, ramenez doucement votre attention vers le centre de votre poitrine. Sentez, ou imaginez, le battement régulier de votre cœur.
Le paysage rouge-ocre qui vous entoure doit sa couleur à l’oxyde de fer qui recouvre toute la planète. Or, ce même élément, ce même fer né au cœur des étoiles, circule en cet instant précis dans votre propre sang. À chaque battement de cœur, il capte l’oxygène que vous respirez pour vous maintenir en vie.
Prenez quelques respirations pour ressentir cette parenté silencieuse. La matière qui teinte un astre à des millions de kilomètres est la même qui vous anime ici et maintenant. Vous n’êtes pas séparé de l’univers que vous contemplez ; vous en êtes fait.`,
        fact: 'L’oxyde de fer colore les plaines martiennes en rouge-ocre, tout comme le fer forgé dans les étoiles fixe l’oxygène dans notre hémoglobine.'
      },
      {
        title: 'Coucher de soleil bleu — Changer de regard',
        visualEffect: 'marsBlueHalo',
        text: `Doucement, le jour décline sur l’horizon martien. Le ciel, qui était ocre et lumineux, commence à changer.
Contrairement à la Terre, où le crépuscule rougeoie, la fine poussière en suspension crée ici un phénomène inverse : autour du soleil qui descend, un halo d’un bleu doux, clair et apaisant s’étend peu à peu.
Laissez ce coucher de soleil bleu remplir votre regard intérieur. Observez cette transition du rouge ardent vers le bleu calme, comme le passage naturel de l’action vers la paix. Ce ciel inversé vous rappelle avec douceur que nos habitudes de perception ne sont jamais figées : il est toujours possible de regarder autrement, avec plus de recul et de sérénité.
Restez quelques instants immobile, simplement présent sous cette lumière bleue.`,
        fact: 'La poussière martienne diffuse préférentiellement la lumière bleue vers l’avant : au crépuscule, le halo autour du Soleil devient bleu pâle.'
      },
      {
        title: 'Retour ancré — Clarté bleue',
        text: `Quand vous vous sentirez prêt, reprenez doucement conscience de votre respiration.
Sentez la gravité terrestre revenir peu à peu sous vos pieds, solide et rassurante. Bougez légèrement les doigts, les orteils, puis étirez-vous si vous en ressentez le besoin.
Gardez avec vous un peu de cette légèreté, de ce silence et de cette clarté bleue. Prenez une dernière inspiration profonde, expirez doucement, et ouvrez les yeux.`,
        fact: 'Un jour martien (un sol) dure 24 h 39 — un rythme étonnamment proche de notre horloge biologique terrestre.'
      }
    ]
  },
  {
    id: 'pluton',
    name: 'Pluton',
    featured: true,
    era: 'Monde du télescope',
    defaultRhythm: '4-6',
    culturalWink: '1930 · Venetia Burney (11 ans) & New Horizons (2015) — Le cœur des confins',
    culturalNote: 'Découvert en 1930 et baptisé par Venetia Burney (11 ans) d’après le dieu de l’invisible ; en 2015, la sonde New Horizons a révélé son immense plaine glacée en forme de cœur.',
    subtitle: 'Pluton — Lointain, tendresse et brume bleue',
    droneHz: 98,
    steps: [
      {
        title: 'Aux confins — S’éloigner du bruit',
        text: `Rejoignez ce monde lointain, baptisé par une enfant d’après le gardien de l’invisible, qui poursuit sa route indifférent aux étiquettes.
Laissez-vous glisser loin, très loin. Au-delà de Mars. Au-delà des géantes. Jusqu’à un petit monde glacé, au bord du royaume des planètes.
Ici, le Soleil n’est plus qu’une étoile très brillante. Sa lumière a mis plus de cinq heures à venir.
Les messages, les demandes, les bruits du jour mettraient autant de temps à vous rejoindre. Pour l’instant, aucun n’est arrivé.
Sentez cette distance comme un repos. Tout existe encore. Tout peut attendre un peu.`,
        fact: 'Pluton tourne à environ 5,9 milliards de km du Soleil en moyenne. La lumière met à peu près 5 heures et demie à y parvenir.'
      },
      {
        title: 'Midi au crépuscule — Aimer la pénombre',
        text: `Autour de vous, c’est le plein midi. Pourtant, la lumière est douce, comme chez nous juste après le coucher du Soleil.
On y voit bien. Mais rien n’éblouit.
Laissez vos yeux se détendre dans cette clarté basse. Laissez votre visage s’adoucir. Il n’est pas nécessaire que tout soit vif pour être vivant.
Votre corps aussi est presque sans poids. Un pas suffirait pour flotter un moment.
Soyez là, léger, dans cette pénombre tranquille.`,
        fact: 'Chaque jour, près du lever ou du coucher du Soleil, la clarté sur Terre égale un instant celle de midi sur Pluton. La gravité y vaut environ 6 % de la nôtre.'
      },
      {
        title: 'Un cœur de glace — Tendresse et lenteur',
        text: `Devant vous s’étend une vaste plaine claire. Vue du ciel, elle fait partie d’un immense cœur.
Longtemps, nous n’avons connu de Pluton qu’un point flou. Il a fallu s’en approcher pour découvrir ce cœur, et des montagnes, et des glaciers qui bougent encore.
Il y a peut-être en vous, ou chez quelqu’un près de vous, une région que l’on croit froide et lointaine. Approchez-vous doucement. Sans rien exiger.
Posez votre attention sur votre propre cœur. Il bat. Il est là.
Offrez-lui quelques respirations.`,
        fact: 'En 2015, la sonde New Horizons a révélé ce cœur clair. Sa moitié ouest est un glacier d’azote. Autour, des montagnes sont faites de blocs de glace d’eau.'
      },
      {
        title: 'La brume bleue — Regarder en arrière',
        visualEffect: 'plutoBacklit',
        text: `Le Soleil glisse maintenant derrière Pluton. Le petit monde devient sombre.
Et tout autour, un anneau bleu s’allume. C’est son ciel, une brume très fine, que la lumière traverse à contre-jour.
De face, on ne la remarquait presque pas. Il a fallu passer de l’autre côté, puis se retourner.
Pensez à un moment récent, simple, que vous avez traversé sans le voir. Regardez-le d’ici, à contre-jour. Peut-être avait-il, lui aussi, un bord de lumière.
Restez devant cet anneau bleu. Il n’y a rien d’autre à faire.`,
        fact: 'New Horizons a photographié cette brume bleue en s’éloignant de Pluton. Elle monte à plus de 200 km. Ses minuscules particules diffusent surtout la lumière bleue.'
      },
      {
        title: 'Retour accompagné — Rester relié',
        text: `Avant de partir, regardez à côté de Pluton. Une grande lune, Charon, lui fait face. Elles tournent ensemble et se montrent toujours le même visage.
Même aux confins, personne n’est tout à fait seul.
Revenez maintenant. Passez les géantes, puis Mars, puis la Lune. Sentez vos pieds, vos mains, la pièce autour de vous.
Gardez la qualité de Pluton : la douceur, même de loin, et un cœur que l’on prend le temps de découvrir.
Inspirez. Expirez. Et ouvrez les yeux.`,
        fact: 'Pluton et Charon se font toujours face et tournent ensemble en 153 heures, un peu plus de six jours. Découverte en 1930, Pluton n’aura bouclé son premier tour observé du Soleil qu’en 2178.'
      }
    ]
  },
  {
    id: 'terre',
    name: 'Terre',
    era: 'Mémoire ancienne',
    defaultRhythm: '5-5',
    culturalWink: 'Gaïa · Pachamama · Prithvi · Geb — Sol nourricier & Earthrise (1968)',
    culturalNote: 'Honorée comme sol et matrice nourricière — Gaïa en Grèce, Pachamama dans les Andes, Prithvi en Inde, Geb en Égypte — avant le choc contemplatif d’Earthrise (1968).',
    subtitle: 'Terre — L’oasis bleue, le bouclier et le souffle vivant',
    droneHz: 128,
    steps: [
      {
        title: 'S’élever — Effet de surplomb',
        text: `Songez un instant à ce sol que les anciens nommaient Gaïa ou mère nourricière, et que nos yeux savent aujourd’hui si mince dans le noir du ciel.
Inspirez lentement et imaginez-vous quitter le bruit des couloirs pour monter au-dessus des nuages.
Sous vos yeux apparaît la courbure lumineuse de la Terre : un bleu profond, des rubans de brume blanche, un silence immense.
À cette altitude, les petits tracas du quart de travail retrouvent leur juste taille.`,
        fact: 'Les astronautes nomment « effet de surplomb » (Overview Effect) ce calme profond ressenti en voyant la fragilité de la Terre depuis l’orbite.'
      },
      {
        title: 'Un vernis d’air — Précision du souffle',
        text: `Observez le fin filet bleu qui entoure l’horizon terrestre. C’est toute l’atmosphère qui nous abrite et nous nourrit.
Prenez conscience de l’air frais qui entre par vos narines : il a traversé des forêts, des océans, des milliers de kilomètres avant de vous rejoindre ici.`,
        fact: '99 % de la masse de l’atmosphère terrestre se concentre dans les 30 premiers kilomètres — l’épaisseur d’une peau de pomme à l’échelle du globe.'
      },
      {
        title: 'La magnétosphère — Laisser glisser',
        text: `Invisible autour de la planète, un champ magnétique dévie en continu le vent solaire. Il ne combat pas ; il courbe simplement la trajectoire et transforme le choc en aurores.
À chaque expiration, laissez les sollicitations de la journée glisser autour de vous avec cette même souplesse.`,
        fact: 'La magnétosphère terrestre nous protège des particules chargées émises par le Soleil à plus de 400 km/s.'
      },
      {
        title: 'Cycle de l’eau — Fluidité',
        text: `Océan, vapeur, nuage, neige ou rivière : l’eau change de forme sans jamais se briser.
Détendez vos épaules, vos poignets, le creux de votre ventre. Retrouvez cette fluidité tranquille entre deux vagues de visiteurs.`,
        fact: 'La Terre est la seule planète connue où l’eau coexiste naturellement sous ses états liquide, solide et gazeux en surface.'
      },
      {
        title: 'Retour sur le sol — Présence',
        text: `Redescendez doucement jusqu’à Montréal, jusqu’au Planétarium, jusqu’à votre chaise.
Sentez vos appuis solides. Vous êtes bien là, ancré sur la plus rare des oasis.`,
        fact: 'La Terre parcourt environ 107 000 km chaque heure autour du Soleil sans que nous ne sentions la moindre secousse.'
      }
    ]
  },
  {
    id: 'lune',
    name: 'Lune',
    era: 'Mémoire ancienne',
    defaultRhythm: '4-6',
    culturalWink: 'Séléné · Chang’e · Sîn · Chandra — Première horloge des nuits et des marées',
    culturalNote: 'Première horloge de l’humanité — tantôt féminine (Séléné, Artémis, Chang’e en Chine), tantôt masculine (Sîn en Mésopotamie, Khonsou en Égypte, Chandra en Inde).',
    subtitle: 'Lune — Silence absolu et rythme des marées',
    droneHz: 136,
    steps: [
      {
        title: 'Le vide silencieux — Repos auditif',
        text: `Voici cette première horloge des anciens, tour à tour déesse ou gardien des nuits, qui croît et décroît sans jamais se hâter.
Après les groupes, les caisses et les annonces dans les corridors, posez vos pieds imaginaires sur la poussière grise de la Lune.
Sans atmosphère, aucun son ne se propage. Offrez à vos oreilles et à votre système nerveux quelques secondes de silence minéral total.`,
        fact: 'En l’absence d’air pour transporter les vibrations, la surface lunaire baigne dans un silence absolu.'
      },
      {
        title: 'Un sixième de poids — Souplesse',
        text: `Ici, votre corps ne pèse qu’un sixième de son poids terrestre. Vos pas deviennent lents, presque suspendus.
Laissez vos jambes, vos épaules et votre nuque relâcher toute fatigue accumulée debout.`,
        fact: 'La gravité à la surface de la Lune vaut 16,5 % de celle de la Terre (1,62 m/s²).'
      },
      {
        title: 'Flux et reflux — Accepter les vagues',
        text: `Depuis cette distance, la Lune soulève les océans de la Terre puis les laisse redescendre, sans jamais forcer.
Au musée aussi, l’achalandage a ses marées hautes et ses accalmies. Inspirez dans la montée, expirez dans le reflux.`,
        fact: 'L’attraction lunaire stabilise l’inclinaison de l’axe terrestre à environ 23,4°, garantissant la régularité de nos saisons.'
      },
      {
        title: 'Lever de Terre — Changer d’angle',
        text: `Au-dessus de l’horizon lunaire immobile, la Terre bleue reste suspendue dans le ciel noir.
Regardez votre journée depuis ce point de vue tranquille : tout ce que vous faites pour accueillir les visiteurs fait partie d’une histoire plus grande.`,
        fact: 'La Lune étant en rotation synchrone, la Terre reste presque fixe dans le ciel d’un observateur lunaire.'
      },
      {
        title: 'Retour léger',
        text: `Ramenez avec vous ce silence intérieur et cette démarche légère. Prenez une inspiration paisible, puis ouvrez doucement les yeux.`,
        fact: 'La lumière réfléchie par la Lune met seulement 1,28 seconde à franchir les 384 400 km jusqu’à nos yeux.'
      }
    ]
  },
  {
    id: 'mercure',
    name: 'Mercure',
    era: 'Mémoire ancienne',
    defaultRhythm: '4-4-4-4',
    culturalWink: '« …Nabû, Thot, Hermès : partout, l’astre furtif des passages et de l’esprit clair… »',
    culturalNote: 'Visible brièvement à l’aube ou au crépuscule, messager des seuils (Nabû, Thot, Hermès, Budha) et « vif-argent » des traditions alchimiques qui relie les contraires sans jamais se figer.',
    subtitle: 'Mercure — Seuil du jour, vif-argent et pensée claire',
    droneHz: 144,
    steps: [
      {
        title: 'Habiter le seuil — Entre deux tâches',
        text: `Posez-vous à l’instant exact où une tâche s’achève et où la suivante n’a pas encore commencé.
Visible seulement à l’aube ou au crépuscule, Mercure est le vif-argent des anciens alchimistes, toujours en mouvement sur le seuil du jour.
Prenez une inspiration nette, puis une courte pause poumons pleins : vous n’avez rien à précipiter dans cet entre-deux.`,
        fact: 'Mercure boucle une orbite autour du Soleil en seulement 88 jours terrestres, ce qui la rend brièvement visible près de l’horizon à l’aube ou au couchant.'
      },
      {
        title: 'La ligne du terminateur — Juste milieu',
        text: `Sur Mercure, la face éclairée brûle tandis que la face nocturne gèle profondément. Pourtant, entre les deux court une fine bande de crépuscule où la température demeure douce et équilibrée.
Ramenez votre attention vers ce même point d’équilibre intérieur : ni tendu dans l’urgence, ni engourdi par la fatigue. Simplement lucide.`,
        fact: 'Sans atmosphère épaisse pour répartir la chaleur, Mercure oscille entre +430 °C le jour et −180 °C la nuit, séparés par une mince zone tempérée au terminateur.'
      },
      {
        title: 'Laisser les pensées glisser — Vif-argent',
        text: `Comme une goutte de mercure qui roule sur la pierre sans jamais s’y accrocher, observez vos pensées de la journée passer devant vous.
Une question de visiteur, un horaire, un détail de salle : regardez chaque pensée briller un instant, puis glisser hors de votre champ sans coller.`,
        fact: 'Dans les traditions alchimiques arabo-islamique, indienne et européenne, le mercure symbolisait la fluidité mentale qui traverse les opposés sans s’y fixer.'
      },
      {
        title: 'Ciel d’encre en plein jour — Clarté vive',
        text: `Malgré la proximité du Soleil, le ciel au-dessus de Mercure reste d’un noir pur, criblé d’étoiles immobiles.
Sentez vos yeux se détendre et votre regard intérieur s’éclaircir. Au milieu de l’agitation d’un musée, il est toujours possible de garder ce ciel clair au-dessus de soi.`,
        fact: 'La gravité de surface sur Mercure (3,70 m/s²) vaut 38 % de celle de la Terre — quasiment identique à celle de Mars malgré sa petite taille.'
      },
      {
        title: 'Retour alerte et posé',
        text: `Revenez doucement vers vos mains, vos épaules et votre respiration carrée.
Vous repartez vers votre poste l’esprit vif, léger et disponible — prêt à accueillir la suite sans surcharge.`,
        fact: 'En raison de sa résonance 3:2 entre rotation et orbite, un jour solaire complet sur Mercure (d’un lever de Soleil au suivant) dure 176 jours terrestres.'
      }
    ]
  },
  {
    id: 'venus',
    name: 'Vénus',
    era: 'Mémoire ancienne',
    defaultRhythm: '5-5',
    culturalWink: '« …Inanna, Aphrodite, Shukra et les codex mayas : lumière fidèle des seuils du jour… »',
    culturalNote: 'Astre le plus brillant après le Soleil et la Lune — Inanna/Ishtar, Aphrodite/Vénus, Shukra en Inde, et repère majeur de l’astronomie maya qui suivait son cycle exact de 584 jours.',
    subtitle: 'Vénus — Étoile de l’aube, voile doré et douceur du soir',
    droneHz: 132,
    steps: [
      {
        title: 'Double visage — Relier matin et soir',
        text: `Imaginez la première lumière qui s’allume au-dessus de l’horizon lorsque le jour s’éveille, ou la dernière qui veille quand le ciel s’apaise.
C’est celle que les anciens ont tour à tour nommée étoile de l’aube et étoile du soir.
Inspirez l’élan calme du matin ; expirez la douceur qui dépose les efforts de la journée.`,
        fact: 'Vénus est l’objet naturel le plus brillant du ciel terrestre après le Soleil et la Lune, visible tantôt à l’aube, tantôt au crépuscule.'
      },
      {
        title: 'Au-dessus des nuages — Voile doré',
        text: `À cinquante kilomètres d’altitude, au sommet des nuages nacrés de Vénus, la pression et la température deviennent étonnamment proches de celles d’une journée douce sur Terre.
Laissez vos pensées s’élever au-dessus de la pression du rez-de-chaussée, jusque dans cette clarté dorée, vaste et tranquille.`,
        fact: 'Vers 50–55 km d’altitude dans l’atmosphère vénusienne, la pression avoisine 1 atmosphère et la température se situe autour de 20 à 30 °C.'
      },
      {
        title: 'Ralentir à contre-courant',
        text: `Vénus tourne si lentement sur elle-même — et en sens inverse des autres planètes — que sa journée dure plus longtemps que son année.
Offrez-vous le droit de ralentir à contre-courant de l’agitation. Sur chaque expiration, desserrez la mâchoire, la nuque et le creux des épaules.`,
        fact: 'Vénus effectue une rotation rétrograde complète en 243 jours terrestres, soit plus long que sa révolution de 225 jours autour du Soleil.'
      },
      {
        title: 'Éclat sans effort',
        text: `L’éclat si familier de Vénus vient simplement de ses nuages qui reflètent doucement la lumière du Soleil.
Vous n’avez pas à forcer pour être une présence lumineuse auprès des visiteurs : votre calme intérieur suffit déjà à rayonner.`,
        fact: 'Grâce à son épaisse couverture nuageuse, Vénus réfléchit environ 76 % de la lumière solaire qu’elle reçoit (un albédo record parmi les planètes).'
      },
      {
        title: 'Retour apaisé',
        text: `Ramenez cette lumière dorée et cette lenteur bienveillante jusqu’à votre respiration présente.
Sentez vos appuis, bougez doucement les doigts, et rouvrez les yeux en paix avec les deux versants de votre journée.`,
        fact: 'Les astronomes mayas avaient consigné dans le Codex de Dresde le cycle synodique de Vénus (584 jours) avec une précision remarquable.'
      }
    ]
  },
  {
    id: 'saturne',
    name: 'Saturne',
    era: 'Mémoire ancienne',
    defaultRhythm: '4-6',
    culturalWink: 'Kayamānu · Shani · Saturnales — L’étoile du centre et du temps long',
    culturalNote: 'Planète la plus lente visible à l’œil nu (~30 ans par orbite) : Kayamānu (« le constant ») à Babylone, les Saturnales romaines, Shani en Inde et l’étoile du centre en Chine.',
    subtitle: 'Saturne — Finesse des anneaux et harmonie orbitale',
    droneHz: 116,
    steps: [
      {
        title: 'L’illusion du lourd — Finesse de cristal',
        text: `Entrez dans le rythme de cet astre patient que les anciens de Babylone nommaient le constant.
Contemplez les anneaux immenses de Saturne. De loin, ils paraissent massifs et solides.
Pourtant, ils sont plus fins qu’une feuille de papier à l’échelle de la planète. Ce qui semble immense dans une grosse journée peut souvent se traverser avec plus de légèreté.`,
        fact: 'Les anneaux principaux s’étendent sur 280 000 km de diamètre, mais ne mesurent souvent que 10 à 30 mètres d’épaisseur.'
      },
      {
        title: 'Des milliards d’orbites sans heurt',
        text: `Chaque éclat de glace suit patiemment sa propre trajectoire, séparé de ses voisins par des divisions nettes comme celle de Cassini.
Dans une équipe, chacun a son orbite : vous n’avez pas besoin de porter toutes les orbites à la fois.`,
        fact: 'Les anneaux sont composés à plus de 99 % de glace d’eau pure, allant du grain de poussière au bloc de la taille d’une maison.'
      },
      {
        title: 'Plus légère que l’eau',
        text: `Malgré sa taille géante, Saturne a une densité si faible qu’elle flotterait sur un océan assez vaste.
Laissez votre cage thoracique s’ouvrir sur l’inspiration, comme si votre souffle vous portait sans effort.`,
        fact: 'La densité moyenne de Saturne est de 0,687 g/cm³, inférieure à celle de l’eau liquide (1 g/cm³).'
      },
      {
        title: 'Lumière champagne — Clarté douce',
        text: `À près d’un milliard et demi de kilomètres du Soleil, la lumière qui baigne Saturne est dorée, posée, sans agressivité.
Laissez cette clarté tiède détendre votre regard et vos tempes.`,
        fact: 'La lumière du Soleil met environ 80 minutes à atteindre Saturne.'
      },
      {
        title: 'Équilibre retrouvé',
        text: `Revenez doucement vers votre poste avec ce sens d’ordre paisible et d’équilibre entre les orbites.`,
        fact: 'Un jour sur Saturne ne dure que 10 heures et 33 minutes.'
      }
    ]
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    era: 'Mémoire ancienne',
    defaultRhythm: '5-5',
    culturalWink: 'Marduk · Zeus · Brihaspati · Mùxīng — Sagesse et cycle des douze années',
    culturalNote: 'Dieu souverain du ciel et de l’ordre (Marduk à Babylone, Zeus/Jupiter), figure de sagesse en Inde (Brihaspati) et repère du cycle de douze années (Mùxīng) en Chine.',
    subtitle: 'Jupiter — Grand espace, souffle ample et ancrage calme',
    droneHz: 92,
    steps: [
      {
        title: 'Respirer grand — Vaste horizon',
        text: `Ouvrez-vous à ce géant souverain que l’Antiquité associait à la sagesse et à l’ampleur du ciel.
Imaginez les rubans nuageux immenses de Jupiter qui s’étendent sur des dizaines de milliers de kilomètres.
Donnez de l’espace à votre respiration : inspirez largement jusque dans les côtes basses, expirez sans précipitation.`,
        fact: 'Jupiter est si vaste qu’elle pourrait contenir plus de 1 300 Terres en volume.'
      },
      {
        title: 'Observer la tempête de loin',
        text: `La Grande Tache rouge tourbillonne depuis des siècles. Pourtant, contemplée depuis l’espace, elle reste silencieuse et contenue dans sa bande.
Observez le tourbillon d’une journée achalandée avec ce même recul calme.`,
        fact: 'La Grande Tache rouge est un anticyclone plus large que le diamètre entier de la Terre.'
      },
      {
        title: 'Le gardien discret',
        text: `Par sa masse, Jupiter dévie quantité de comètes et d’astéroïdes, protégeant silencieusement le Système solaire interne.
Reconnaissez la valeur de votre présence stable : votre calme rassure naturellement les visiteurs autour de vous.`,
        fact: 'Jupiter rassemble à elle seule plus de deux fois la masse de toutes les autres planètes réunies.'
      },
      {
        title: 'Le ballet des quatre lunes',
        text: `Autour d’elle, Io, Europe, Ganymède et Callisto dansent dans une résonance précise, chacune à son rythme.
Relâchez le besoin de tout contrôler d’un seul coup : chaque chose arrive en son temps.`,
        fact: 'Io, Europe et Ganymède sont liées par une résonance orbitale exacte 4:2:1 découverte par Laplace.'
      },
      {
        title: 'Ancrage solide',
        text: `Sentez à nouveau vos pieds sur le sol, solide, vaste et serein. Prenez une dernière grande expiration et ouvrez les yeux.`,
        fact: 'Malgré sa taille gigantesque, Jupiter effectue un tour complet sur elle-même en 9 heures et 55 minutes.'
      }
    ]
  },
  {
    id: 'neptune',
    name: 'Neptune',
    era: 'Monde du télescope',
    defaultRhythm: '4-6',
    culturalWink: '« …septembre 1846 — Le Verrier & Galle : la première planète révélée par la pensée… »',
    culturalNote: 'Première planète découverte par la pensée en 1846 : Urbain Le Verrier et John Couch Adams calculèrent sa position par les infimes décalages d’Uranus avant que le télescope ne la confirme.',
    subtitle: 'Neptune — Profondeur d’azur et intuition silencieuse',
    droneHz: 104,
    steps: [
      {
        title: 'Devinée avant d’être vue — Écoute fine',
        text: `Glissez loin dans l’azur profond, jusqu’à ce monde bleu que l’esprit humain a deviné par le calcul avant même que l’œil ne le voie.
Bien avant qu’une émotion ou une fatigue ne déborde, de petits signes discrets murmurent déjà en nous.
Sur chaque expiration longue, écoutez calmement ce qui demande un peu de repos sous la surface.`,
        fact: 'En septembre 1846, Johann Galle pointa son télescope à moins d’un degré de la position prédite par les équations d’Urbain Le Verrier.'
      },
      {
        title: 'Quatre heures de lumière — Grand recul',
        text: `À quatre milliards et demi de kilomètres du Soleil, la lumière met plus de quatre heures à parvenir jusqu’à Neptune.
Dans ce bleu profond, rien ne presse à la seconde. Laissez votre respiration s’allonger, comme une houle lente sous un océan nocturne.`,
        fact: 'Neptune orbite à environ 4,5 milliards de km du Soleil ; une année neptunienne équivaut à 165 années terrestres.'
      },
      {
        title: 'Sous les vents — Le calme des profondeurs',
        text: `Dans la haute atmosphère de Neptune soufflent les vents les plus rapides du Système solaire. Pourtant, dès que l’on plonge vers les couches profondes, tout devient dense, silencieux et stable.
Même quand la surface d’une journée s’agite, un espace calme demeure intact au centre de votre poitrine.`,
        fact: 'Les vents neptuniens dépassent 2 000 km/h en haute altitude, alimentés par la chaleur interne qui remonte des profondeurs.'
      },
      {
        title: 'Pluie de clarté — L’invisible précieux',
        text: `Tout au fond de ce géant de glace, la pression transforme silencieusement le carbone en éclats de diamant qui tombent avec lenteur.
Reconnaissez les petites attentions invisibles que vous offrez chaque jour aux visiteurs et à vos collègues : elles ont une valeur réelle, même sans applaudissements.`,
        fact: 'Les modèles planétaires suggèrent que la pression extrême dans le manteau de Neptune peut cristalliser le carbone du méthane en pluie de diamants.'
      },
      {
        title: 'Retour limpide',
        text: `Remontez paisiblement vers la lumière du jour, en gardant la profondeur d’azur et l’écoute calme de Neptune.
Sentez vos pieds ancrés, prenez une dernière expiration douce, et ouvrez les yeux.`,
        fact: 'Découverte en 1846, Neptune a achevé sa toute première orbite complète observée par l’humanité en juillet 2011.'
      }
    ]
  },
  {
    id: 'soleil',
    name: 'Soleil',
    era: 'Mémoire ancienne',
    defaultRhythm: '5-5',
    culturalWink: 'Râ · Sūrya · Inti · Amaterasu · Saule — Source universelle du matin',
    culturalNote: 'Vénéré sur presque tous les continents comme source de vie et d’ordre — Râ en Égypte, Sūrya en Inde, Inti chez les Incas, mais aussi déesse solaire au Japon (Amaterasu) et chez les peuples baltes (Saule).',
    subtitle: 'Soleil — Chaleur posée et recharge lumineuse',
    droneHz: 146,
    steps: [
      {
        title: 'Cœur calme — Chaleur douce',
        text: `Devant vous rayonne ce foyer que tant de civilisations, de Râ à Amaterasu, ont salué chaque matin comme la source même de la vie.
Placez votre attention au centre de votre poitrine et imaginez une chaleur dorée, stable, jamais brûlante.
Il suffit de quelques minutes de vraie pause pour recharger profondément votre attention.`,
        fact: 'Le Soleil représente 99,86 % de toute la masse du Système solaire.'
      },
      {
        title: 'La patience du photon',
        text: `Un grain de lumière né au cœur du Soleil met des dizaines de milliers d’années à remonter lentement jusqu’à sa surface, avant de traverser l’espace vers nous en huit minutes.
Rien de précieux ne se fait dans la panique : laissez votre rythme ralentir.`,
        fact: 'La lumière solaire franchit les 150 millions de kilomètres jusqu’à la Terre en 8 minutes et 20 secondes.'
      },
      {
        title: 'Rayonner sans s’épuiser',
        text: `Accueillir le public dans un musée demande générosité et écoute.
Sur chaque inspiration, recevez cette chaleur ; sur chaque expiration, relâchez la tension de vos épaules et de votre visage.`,
        fact: 'Chaque seconde, le Soleil transforme environ 600 millions de tonnes d’hydrogène en hélium.'
      },
      {
        title: 'Couronne silencieuse',
        text: `Autour du disque solaire brille une couronne fine que l’on n’admire vraiment que lors des éclipses.
Votre pause-dîner est votre éclipse : c’est elle qui révèle et préserve votre éclat pour la suite de la journée.`,
        fact: 'La couronne solaire atteint plus d’un million de degrés alors que la surface visible avoisine 5 500 °C.'
      },
      {
        title: 'Retour lumineux',
        text: `Étirez doucement vos doigts, vos épaules et votre dos. Emportez cette clarté calme pour la seconde moitié de votre quart.`,
        fact: 'Les photons qui éclairent aujourd’hui le Planétarium ont commencé leur voyage au cœur du Soleil avant l’apparition de l’écriture.'
      }
    ]
  }
];
