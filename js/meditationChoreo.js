// ============================================================================
// MEDITATION AUDIO-CLOCK CHOREOGRAPHY SCORE SHEET (V15.5 — LOTS 1 & 2: 30/50 SCENES)
// Maps each recorded Tova voice track's exact spoken timestamps (0..1) into
// smooth continuous cue channels [cueA, cueB, cueC, cueD] driving both the
// WebGL GPU atmospheric shader (`meditationShader.js`) and 2D physics overlay
// (`meditationStage.js`).
//
// Measured directly from real studio Tova M4A tracks (RMS phrase detection):
//   Lot 1 — Mars  1..5: 98.2s | 84.6s | 83.9s | 84.4s | 52.9s
//   Lot 1 — Terre 1..5: 58.0s | 36.6s | 37.5s | 34.6s | 25.1s
//   Lot 1 — Lune  1..5: 46.1s | 29.2s | 34.1s | 35.9s | 22.5s
//   Lot 2 — Soleil  1..5: 39.1s | 30.2s | 27.0s | 26.3s | 22.6s
//   Lot 2 — Mercure 1..5: 44.4s | 42.7s | 31.2s | 32.3s | 26.2s
//   Lot 2 — Vénus   1..5: 35.7s | 37.4s | 39.3s | 29.2s | 29.6s
// ============================================================================

export function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Reusable zero-allocation output object for 120Hz rAF loop
const CUE_OUT = {
  shaderMode: 0,
  c0: 0,
  c1: 0,
  c2: 0,
  c3: 0,
  // Dynamic palette tinting (0 = baseline planet palette)
  warmShift: 0,
  coolShift: 0
};

/**
 * Evaluate exact voice-synchronized choreography curves for (astreId, stepIdx, prog).
 * Returns a shared mutable object (read immediately in the same frame — zero GC!).
 */
export function evaluateChoreography(astreId, stepIdx, prog) {
  let shaderMode = 0;
  let c0 = 0;
  let c1 = 0;
  let c2 = 0;
  let c3 = 0;
  let warmShift = 0;
  let coolShift = 0;

  // ==========================================================================
  // LOT 1A: MARS (5/5 EXACT TOVA TIMING)
  // ==========================================================================
  if (astreId === 'mars') {
    if (stepIdx === 0) {
      // mars-1 (98.2s):
      // 0.01-0.10: "dieu du feu et de la guerre -> vaste calme minéral"
      // 0.13-0.29: "contact avec le sol / gravité"
      // 0.34-0.59: "attraction diminue -> 38% -> presque 3x plus léger"
      // 0.64-0.94: "épaules s'abaisser... pensées flottent doucement"
      shaderMode = 0;
      c0 = 1.0 - smoothstep(0.06, 0.22, prog); // Ancient fire glow cooling into mineral calm
      c1 = smoothstep(0.32, 0.60, prog);       // 38% buoyant levitation lift
      c2 = smoothstep(0.60, 0.90, prog);       // Weightless dust suspension serenity
      warmShift = c0 * 0.45;
    } else if (stepIdx === 1) {
      // mars-2 (84.6s):
      // 0.02-0.19: "vaste paysage minéral... 100x moins dense"
      // 0.23-0.33: "les bruits aigus s'amortissent aussitôt"
      // 0.46-0.78: "bruit aigu du stress perdre de sa force, s'éteindre"
      // 0.84-0.93: "il ne reste que le souffle et un silence vaste"
      shaderMode = 0;
      c0 = smoothstep(0.18, 0.76, prog);       // Acoustic damping (0 = active ripples -> 1 = total hush)
      c1 = smoothstep(0.70, 0.92, prog);       // Deep silent vastness aura
      coolShift = c1 * 0.22;
    } else if (stepIdx === 2) {
      // mars-3 (83.9s):
      // 0.01-0.20: "centre de votre poitrine... battement régulier du cœur"
      // 0.26-0.58: "oxyde de fer... né au cœur des étoiles... circule dans votre sang"
      // 0.64-0.92: "parenté silencieuse... vous n'êtes pas séparé de l'univers"
      shaderMode = 8; // Stellar Iron 60-BPM Heartbeat Nebula
      c0 = smoothstep(0.08, 0.28, prog);       // Heartbeat pulse awakening
      c1 = smoothstep(0.24, 0.62, prog);       // Iron-starlight crimson/gold resonance
      c2 = smoothstep(0.62, 0.90, prog);       // Cosmic kinship unifying glow
      warmShift = c1 * 0.35;
    } else if (stepIdx === 3) {
      // mars-4 (84.4s):
      // 0.02-0.14: "le jour décline... ciel ocre et lumineux commence à changer"
      // 0.19-0.47: "autour du soleil qui descend, un halo d'un bleu doux s'étend peu à peu"
      // 0.52-0.80: "transition du rouge ardent vers le bleu calme"
      // 0.86-0.91: "immobile, simplement présent sous cette lumière bleue"
      shaderMode = 1; // Live Ochre -> Blue Mie Sunset Shader
      c0 = smoothstep(0.13, 0.54, prog);       // Sun descent & Mie blue halo bloom
      c1 = smoothstep(0.45, 0.86, prog);       // Deep cerulean twilight & zenith stars
      coolShift = c0 * 0.65;
    } else if (stepIdx === 4) {
      // mars-5 (52.9s):
      // 0.02-0.28: "gravité terrestre revenir sous vos pieds, solide et rassurante"
      // 0.56-0.92: "gardez cette légèreté, ce silence et cette clarté bleue"
      shaderMode = 0;
      c0 = 1.0 - smoothstep(0.06, 0.42, prog); // Lingering Martian blue clarity -> grounded gold
      c1 = smoothstep(0.20, 0.72, prog);       // Grounded solid terrestrial dawn warmth
      coolShift = c0 * 0.55;
      warmShift = c1 * 0.38;
    }
  }

  // ==========================================================================
  // LOT 1B: TERRE (5/5 EXACT TOVA TIMING)
  // ==========================================================================
  else if (astreId === 'terre') {
    if (stepIdx === 0) {
      // terre-1 (58.0s):
      // 0.02-0.22: "ce sol que les anciens nommaient Gaïa ou mère nourricière"
      // 0.28-0.55: "quitter le bruit des couloirs pour monter au-dessus des nuages"
      // 0.62-0.90: "courbure lumineuse de la Terre : bleu profond, silence immense"
      shaderMode = 0;
      c0 = 1.0 - smoothstep(0.14, 0.36, prog); // Warm emerald-gold Gaïa cradle
      c1 = smoothstep(0.26, 0.72, prog);       // Orbital Overview Effect ascent & pull-back
      c2 = smoothstep(0.56, 0.88, prog);       // Crisp orbital sapphire limb clarity
      warmShift = c0 * 0.42;
      coolShift = c1 * 0.35;
    } else if (stepIdx === 1) {
      // terre-2 (36.6s):
      // 0.04-0.34: "fin filet bleu qui entoure l'horizon terrestre... toute l'atmosphère"
      // 0.44-0.84: "l'air frais... a traversé des forêts, des océans"
      shaderMode = 0;
      c0 = smoothstep(0.06, 0.38, prog);       // Razor-thin 30km sapphire atmospheric rim glow
      c1 = smoothstep(0.40, 0.84, prog);       // Cool forest-ocean breath stream wisps
      coolShift = c0 * 0.30;
    } else if (stepIdx === 2) {
      // terre-3 (37.5s):
      // 0.03-0.21: "champ magnétique dévie en continu le vent solaire"
      // 0.31-0.50: "courbe simplement la trajectoire et transforme le choc en aurores"
      // 0.63-0.84: "laissez les sollicitations glisser avec cette même souplesse"
      shaderMode = 3; // Live Solar Wind Deflection + Polar Auroras
      c0 = smoothstep(0.04, 0.28, prog);       // Bow-shock magnetic shield illumination
      c1 = smoothstep(0.28, 0.56, prog);       // Polar emerald-violet aurora ignition (exact 0.31 cue!)
      c2 = smoothstep(0.58, 0.88, prog);       // Silky calm flowing serenity
    } else if (stepIdx === 3) {
      // terre-4 (34.6s):
      // 0.04-0.32: "Océan, vapeur, nuage, neige ou rivière : l'eau change de forme"
      // 0.45-0.83: "Détendez vos épaules... fluidité tranquille"
      shaderMode = 9; // Live WebGL Turquoise Water Caustics & Fluid Vapor
      c0 = smoothstep(0.05, 0.36, prog);       // Water caustics emergence
      c1 = smoothstep(0.42, 0.82, prog);       // Soft slowed tranquil liquid flow
    } else if (stepIdx === 4) {
      // terre-5 (25.1s):
      // 0.05-0.29: "Redescendez doucement jusqu'à Montréal, jusqu'au Planétarium"
      // 0.44-0.80: "appuis solides... ancré sur la plus rare des oasis"
      shaderMode = 0;
      c0 = smoothstep(0.06, 0.46, prog);       // Gentle orbital descent (subtle zoom-in)
      c1 = smoothstep(0.36, 0.82, prog);       // Warm grounded golden-sapphire oasis glow
      warmShift = c1 * 0.42;
    }
  }

  // ==========================================================================
  // LOT 1C: LUNE (5/5 EXACT TOVA TIMING)
  // ==========================================================================
  else if (astreId === 'lune') {
    if (stepIdx === 0) {
      // lune-1 (46.1s):
      // 0.03-0.25: "première horloge des anciens... qui croît et décroît sans jamais se hâter"
      // 0.32-0.65: "poussière grise... Sans atmosphère, aucun son ne se propage"
      // 0.73-0.86: "quelques secondes de silence minéral total"
      shaderMode = 0;
      c0 = smoothstep(0.02, 0.34, prog);       // Continuous lunar phase progression (0->1 during 0.02..0.34!)
      c1 = smoothstep(0.34, 0.78, prog);       // Mineral total silence stillness (stars hush!)
      c2 = 1.0 - smoothstep(0.26, 0.42, prog); // Smooth shadow veil fade-out into full silver moonlight
      coolShift = c1 * 0.25;
    } else if (stepIdx === 1) {
      // lune-2 (29.2s):
      // 0.04-0.43: "un sixième de son poids terrestre... pas lents, presque suspendus"
      // 0.57-0.79: "jambes, épaules et nuque relâcher toute fatigue"
      shaderMode = 0;
      c0 = smoothstep(0.06, 0.48, prog);       // 16.5% lunar buoyant suspension lift
      c1 = smoothstep(0.50, 0.82, prog);       // Soft pearlescent silver weightless mist
    } else if (stepIdx === 2) {
      // lune-3 (34.1s):
      // 0.04-0.27: "soulève les océans de la Terre puis les laisse redescendre"
      // 0.39-0.84: "marées hautes et accalmies. Inspirez dans la montée, expirez dans le reflux."
      shaderMode = 10; // Live WebGL Breath-Synced Silver-Indigo Tidal Swell
      c0 = smoothstep(0.05, 0.34, prog);       // Tidal wave radiance emergence
      c1 = smoothstep(0.38, 0.84, prog);       // Breath-locked rhythmic ebb & flow intensity
    } else if (stepIdx === 3) {
      // lune-4 (35.9s):
      // 0.03-0.29: "Au-dessus de l'horizon lunaire immobile, la Terre bleue reste suspendue"
      // 0.42-0.82: "Regardez votre journée depuis ce point de vue tranquille"
      shaderMode = 11; // Live WebGL Lunar Horizon Silhouette + Radiant Earthrise
      c0 = smoothstep(0.05, 0.38, prog);       // Blue Earth smoothly rising over lunar ridge!
      c1 = smoothstep(0.40, 0.85, prog);       // Tranquil suspended Apollo-8 perspective glow
    } else if (stepIdx === 4) {
      // lune-5 (22.5s):
      // 0.07-0.78: "silence intérieur et démarche légère... ouvrez doucement les yeux"
      shaderMode = 0;
      c0 = smoothstep(0.18, 0.80, prog);       // Subtle warm champagne-dawn awakening rim
      warmShift = c0 * 0.36;
    }
  }

  // ==========================================================================
  // LOT 2A: SOLEIL (5/5 EXACT TOVA TIMING)
  // ==========================================================================
  else if (astreId === 'soleil') {
    if (stepIdx === 0) {
      // soleil-1 (39.1s):
      // 0.03-0.30: "ce foyer que tant de civilisations, de Râ à Amaterasu, ont salué chaque matin"
      // 0.38-0.59: "centre de votre poitrine... chaleur dorée, stable, jamais brûlante"
      // 0.70-0.85: "quelques minutes de vraie pause pour recharger profondément votre attention"
      shaderMode = 0;
      c0 = 1.0 - smoothstep(0.24, 0.42, prog); // Ancient morning-sun rays fanning warmly then folding inward
      c1 = smoothstep(0.36, 0.62, prog);       // Steady amber heart warmth
      c2 = smoothstep(0.66, 0.88, prog);       // Concentric quiet recharge rings
      warmShift = 0.22 * c0 + 0.34 * c1;
    } else if (stepIdx === 1) {
      // soleil-2 (30.2s):
      // 0.04-0.28: "Un grain de lumière né au cœur du Soleil met des dizaines de milliers d'années à remonter"
      // 0.30-0.40: "avant de traverser l'espace vers nous en huit minutes"
      // 0.54-0.80: "Rien de précieux ne se fait dans la panique : laissez votre rythme ralentir"
      shaderMode = 12; // Bespoke WebGL Photon Core-to-Space Journey
      c0 = smoothstep(0.04, 0.32, prog);       // Photon patient ascent from solar core to surface
      c1 = smoothstep(0.28, 0.56, prog);       // Free starlight beam gliding peacefully into space
      c2 = smoothstep(0.50, 0.82, prog);       // Unhurried golden cosmic stillness
      warmShift = 0.24 * c0 + 0.18 * c2;
    } else if (stepIdx === 2) {
      // soleil-3 (27.0s):
      // 0.05-0.20: "Accueillir le public dans un musée demande générosité et écoute"
      // 0.34-0.46: "Sur chaque inspiration, recevez cette chaleur"
      // 0.59-0.78: "sur chaque expiration, relâchez la tension de vos épaules et de votre visage"
      shaderMode = 0;
      c0 = smoothstep(0.04, 0.24, prog);       // Warm golden generosity filaments
      c1 = smoothstep(0.30, 0.56, prog);       // Breath-synced receive/radiate light exchange
      c2 = smoothstep(0.56, 0.82, prog);       // Soft champagne shoulder-release halo
      warmShift = 0.28 * c1 + 0.16 * c2;
    } else if (stepIdx === 3) {
      // soleil-4 (26.3s):
      // 0.05-0.26: "Autour du disque solaire brille une couronne fine que l'on n'admire vraiment que lors des éclipses"
      // 0.43-0.78: "Votre pause-dîner est votre éclipse : c'est elle qui révèle et préserve votre éclat"
      shaderMode = 4; // Upgraded WebGL Total Solar Eclipse & Pearlescent Corona
      c0 = smoothstep(0.08, 0.44, prog);       // Lunar disc gliding into totality right on "éclipses"
      c1 = smoothstep(0.40, 0.78, prog);       // Serene breathing pearlescent totality & twilight stars
      coolShift = 0.45 * c0;
    } else if (stepIdx === 4) {
      // soleil-5 (22.6s):
      // 0.05-0.32: "Étirez doucement vos doigts, vos épaules et votre dos"
      // 0.54-0.79: "Emportez cette clarté calme pour la seconde moitié de votre quart"
      shaderMode = 0;
      c0 = smoothstep(0.06, 0.42, prog);       // Gentle upward radiant stretch rays
      c1 = smoothstep(0.48, 0.82, prog);       // Clear warm gold-ivory dawn rim
      warmShift = 0.36 * c1;
    }
  }

  // ==========================================================================
  // LOT 2B: MERCURE (5/5 EXACT TOVA TIMING)
  // ==========================================================================
  else if (astreId === 'mercure') {
    if (stepIdx === 0) {
      // mercure-1 (44.4s):
      // 0.02-0.19: "l'instant exact où une tâche s'achève et où la suivante n'a pas encore commencé"
      // 0.29-0.51: "Visible seulement à l'aube ou au crépuscule... vif-argent des anciens alchimistes"
      // 0.61-0.87: "inspiration nette, puis courte pause poumons pleins... rien à précipiter"
      shaderMode = 13; // Bespoke WebGL Dawn/Dusk Threshold Horizon
      c0 = smoothstep(0.03, 0.24, prog);       // Luminous threshold horizon emerging between two moments
      c1 = smoothstep(0.28, 0.56, prog);       // Alchemical quicksilver shimmer along twilight edge
      c2 = smoothstep(0.58, 0.88, prog);       // Calm centered stillness in the in-between
      warmShift = 0.24 * c0 * (1.0 - c2 * 0.4);
      coolShift = 0.28 * c2;
    } else if (stepIdx === 1) {
      // mercure-2 (42.7s):
      // 0.03-0.18: "la face éclairée brûle tandis que la face nocturne gèle profondément"
      // 0.27-0.45: "entre les deux court une fine bande de crépuscule... douce et équilibrée"
      // 0.55-0.87: "point d'équilibre intérieur... ni tendu, ni engourdi. Simplement lucide"
      shaderMode = 5; // Upgraded WebGL Day/Night Terminator Equilibrium Ribbon
      c0 = smoothstep(0.04, 0.24, prog);       // Scorching copper day vs frozen indigo night contrast
      c1 = smoothstep(0.25, 0.52, prog);       // Temperate silver-twilight terminator ribbon bloom
      c2 = smoothstep(0.52, 0.86, prog);       // Centered crystal-clear lucidity softening extremes
    } else if (stepIdx === 2) {
      // mercure-3 (31.2s):
      // 0.04-0.28: "Comme une goutte de mercure qui roule sur la pierre sans jamais s'y accrocher"
      // 0.40-0.69: "Une question de visiteur, un horaire, un détail de salle : briller un instant"
      // 0.75-0.82: "puis glisser hors de votre champ sans coller"
      shaderMode = 0;
      c0 = smoothstep(0.05, 0.34, prog);       // Quicksilver droplets gliding smoothly past
      c1 = smoothstep(0.38, 0.68, prog);       // Brief specular thought-glints near center
      c2 = smoothstep(0.68, 0.88, prog);       // Droplets glide cleanly away -> mirror-still silver halo
      coolShift = 0.20 * c2;
    } else if (stepIdx === 3) {
      // mercure-4 (32.3s):
      // 0.04-0.28: "Malgré la proximité du Soleil, le ciel au-dessus de Mercure reste d'un noir pur, criblé d'étoiles immobiles"
      // 0.39-0.83: "yeux se détendre... regard intérieur s'éclaircir... garder ce ciel clair"
      shaderMode = 0;
      c0 = smoothstep(0.05, 0.32, prog);       // Crisp ink-black daylight starfield (twinkle locks still!) + sunlit left limb
      c1 = smoothstep(0.38, 0.82, prog);       // Serene clear-sky crystalline halo
      coolShift = 0.25 * c1;
    } else if (stepIdx === 4) {
      // mercure-5 (26.2s):
      // 0.05-0.26: "Revenez doucement vers vos mains, vos épaules et votre respiration carrée"
      // 0.41-0.77: "repartez vers votre poste l'esprit vif, léger et disponible"
      shaderMode = 0;
      c0 = smoothstep(0.06, 0.36, prog);       // Subtle geometric box-breath (4-4-4-4) luminous frame
      c1 = smoothstep(0.40, 0.80, prog);       // Crisp champagne-silver awake rim
      warmShift = 0.28 * c1;
    }
  }

  // ==========================================================================
  // LOT 2C: VÉNUS (5/5 EXACT TOVA TIMING)
  // ==========================================================================
  else if (astreId === 'venus') {
    if (stepIdx === 0) {
      // venus-1 (35.7s):
      // 0.04-0.28: "première lumière qui s'allume... ou la dernière qui veille quand le ciel s'apaise"
      // 0.38-0.52: "celle que les anciens ont tour à tour nommée étoile de l'aube et étoile du soir"
      // 0.62-0.84: "Inspirez l'élan calme du matin ; expirez la douceur qui dépose les efforts"
      shaderMode = 0;
      c0 = smoothstep(0.05, 0.32, prog);       // Dual dawn-gold & evening-lavender arcs emerge
      c1 = smoothstep(0.36, 0.56, prog);       // Iconic bright Morning/Evening Star diamond gleam
      c2 = smoothstep(0.60, 0.86, prog);       // Breath-harmonized morning/evening veil
      warmShift = 0.26 * c0;
    } else if (stepIdx === 1) {
      // venus-2 (37.4s):
      // 0.03-0.21: "À cinquante kilomètres d'altitude, au sommet des nuages nacrés de Vénus"
      // 0.23-0.43: "pression et température étonnamment proches d'une journée douce sur Terre"
      // 0.54-0.84: "Laissez vos pensées s'élever... jusque dans cette clarté dorée, vaste et tranquille"
      shaderMode = 7; // Upgraded WebGL Golden Pearlescent Cloud-Deck Ascent
      c0 = smoothstep(0.04, 0.34, prog);       // Swirls of champagne cloud deck beneath
      c1 = smoothstep(0.26, 0.52, prog);       // Warm sunlit pearlescent cloud-tops
      c2 = smoothstep(0.52, 0.84, prog);       // Buoyant ascent above the clouds into vast golden clarity
      warmShift = 0.30 * c1 + 0.16 * c2;
    } else if (stepIdx === 2) {
      // venus-3 (39.3s):
      // 0.03-0.31: "Vénus tourne si lentement sur elle-même — et en sens inverse des autres planètes"
      // 0.41-0.52: "Offrez-vous le droit de ralentir à contre-courant de l'agitation"
      // 0.63-0.85: "Sur chaque expiration, desserrez la mâchoire, la nuque et le creux des épaules"
      shaderMode = 0;
      c0 = smoothstep(0.04, 0.34, prog);       // Counter-clockwise retrograde golden rings appear
      c1 = smoothstep(0.38, 0.62, prog);       // Monotonic retrograde deceleration ("ralentir à contre-courant")
      c2 = smoothstep(0.60, 0.86, prog);       // Soft champagne release wave on exhale
      warmShift = 0.24 * c2;
    } else if (stepIdx === 3) {
      // venus-4 (29.2s):
      // 0.05-0.30: "L'éclat si familier de Vénus vient simplement de ses nuages qui reflètent doucement la lumière du Soleil"
      // 0.43-0.80: "Vous n'avez pas à forcer pour être une présence lumineuse : votre calme intérieur suffit déjà"
      shaderMode = 14; // Bespoke WebGL Effortless Pearlescent 76%-Albedo Radiance
      c0 = smoothstep(0.06, 0.36, prog);       // Soft diagonal solar beam touching Venus's clouds
      c1 = smoothstep(0.40, 0.80, prog);       // Effortless velvety champagne reflection radiating with breath
      warmShift = 0.32 * c1;
    } else if (stepIdx === 4) {
      // venus-5 (29.6s):
      // 0.05-0.28: "Ramenez cette lumière dorée et cette lenteur bienveillante jusqu'à votre respiration présente"
      // 0.41-0.81: "Sentez vos appuis... rouvrez les yeux en paix avec les deux versants de votre journée"
      shaderMode = 0;
      c0 = smoothstep(0.06, 0.38, prog);       // Warm golden settling halo
      c1 = smoothstep(0.42, 0.82, prog);       // Harmonious gold & lavender grounded lower rim
      warmShift = 0.34 * c1;
    }
  }

  // ==========================================================================
  // PRESERVED BASELINE CHOREOGRAPHY FOR LOT 3 (Saturne, Jupiter, Neptune, Pluton)
  // ==========================================================================
  else if (astreId === 'pluton' && stepIdx === 3) {
    shaderMode = 2;
    c0 = smoothstep(0.16, 0.56, prog);
  } else if (astreId === 'neptune' && (stepIdx === 2 || stepIdx === 3)) {
    shaderMode = 6;
    c0 = smoothstep(0.18, 0.72, prog);
  }

  CUE_OUT.shaderMode = shaderMode;
  CUE_OUT.c0 = c0;
  CUE_OUT.c1 = c1;
  CUE_OUT.c2 = c2;
  CUE_OUT.c3 = c3;
  CUE_OUT.warmShift = warmShift;
  CUE_OUT.coolShift = coolShift;
  return CUE_OUT;
}
