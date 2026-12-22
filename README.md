# Shardlight

Un RPG 2D façon Final Fantasy (combat inspiré de FF8), pour iPad, Mac et téléphone, en HTML/JavaScript pur. Aucun framework, aucune installation : on ouvre `index.html` et on joue.

**Chapitre 1 : The Heartcrystal** (environ 45 à 60 minutes)
Le Cristal-Cœur du village de Brindlewood s'éteint. Kael, Lyra et Bram traversent les plaines et la forêt de Mistwood jusqu'aux Grottes Murmurantes pour trouver ce qui boit sa lumière.

## L'exploration (façon FF6)

- **Carte du monde** avec mini-carte : le village, la forêt, les grottes dans une vallée de montagnes (accessible seulement en traversant la forêt), un vieux sanctuaire avec un trésor, et une route bloquée vers le Chapitre 2.
- **Forêt de Mistwood** : sentiers qui se séparent, un ruisseau avec des ponts, une clairière ensoleillée, des culs-de-sac avec trésors.
- **Grottes sur 3 étages** : boucles, culs-de-sac, une rivière souterraine, un **passage secret** derrière un mur fissuré (étage 2), et un **monte-charge** à débloquer au fond, qui ramène directement à l'entrée.
- **Lumières** : village au crépuscule avec lanternes, lumière tachetée dans la forêt, grottes sombres éclairées par la lanterne de Kael, les cristaux et les torches.
- **Draw Points rares** : seulement 2 dans le chapitre (dans la clairière de la forêt et dans la salle secrète). La magie vient surtout des monstres.
- **Boutique** de Mira au village : les monstres donnent des Gil.
- **Cartes vivantes** : arbres qui bougent au vent, guirlandes de fanions, fumée des cheminées, oiseaux, lucioles, eau qui coule, gouttes qui tombent dans les grottes, brume, lanternes de mine qui se balancent.
- **Rendu cinéma** : flou de profondeur en haut et en bas de l'écran (effet maquette façon HD-2D), halo autour des lumières, teinte propre à chaque lieu. Menu > System > *Effects: Low* si un appareil rame (le jeu le fait aussi tout seul).
- **Cartes repeintes par Gemini (optionnel)** : voir **GEMINI-MAPS.md**. Les plans à donner à Gemini sont dans le dossier `gemini/`.

## Chapitre 2 : The Sunken Spire

Après la carte de fin du chapitre 1, une mouette messagère arrive de **Saltmere** : le grand cristal du phare de la **Sunken Spire** s'est éteint et les bateaux se brisent sur les rochers.

- **L'éboulement** : à l'ouest des Brindle Plains, Bram le pulvérise avec son Quake Fist et la route s'ouvre.
- **Saltmere Coast** : une nouvelle région de la carte du monde, avec la plage, la chaussée vers la tour et de nouveaux monstres (Tide Crab, Sea Wisp).
- **Saltmere** : un port avec Captain Rourke, Nell, l'auberge de Gwen (30 Gil pour tout soigner), la boutique de Dorran (avec le nouveau Sea Tonic) et un cristal de sauvegarde.
- **La Sunken Spire**, 3 étages :
  - 1F : le grand hall est inondé. Trouve la **roue des marées** à l'est pour vider l'eau et ouvrir le chemin.
  - 2F : un labyrinthe avec un **mur fissuré** secret (indice de Nell) qui cache un Draw Point d'**Aqua** et un coffre.
  - 3F : la salle de la lanterne et le boss, le **Drowned Warden**. Fais **Draw** sur lui pour libérer **Marina, Serpent of the Tides**, la nouvelle Gardienne de l'eau.
- **Nouvelle magie** : Aqua (eau). Les monstres marins craignent la foudre, les Sea Wisps le feu, les Barnacle Brutes la glace.
- La fin du chapitre laisse entrevoir qui éteint les cristaux du royaume...

## Le système de combat (façon FF8)

- **ATB** : chaque héros a une jauge. Quand elle est pleine, il peut agir. Le temps s'arrête pendant que tu choisis (mode « Wait », plus facile pour les enfants).
- **Draw** : vole la magie d'un monstre. *Stock* = la garder, *Cast* = la lancer tout de suite gratuitement.
- **Magic** : lance un sort de ton stock (Flame, Frost, Spark, Heal). Chaque monstre a une faiblesse (« WEAK! » = dégâts x2).
- **Junction** : dans le Menu, on donne un Gardien à un héros, puis on junctionne sa magie à ses stats. 30 Heal sur les PV = +300 PV. Chaque sort ne va que sur une case, et l'écran montre l'avant/après (Force 24 → 41). Boutons *Attack*, *Magic*, *Defense* pour tout régler d'un coup, *Clear* pour tout retirer. Attention : lancer un sort baisse le stock, donc le bonus.
- **Elem-Atk / Elem-Def** : Pyra et Voltan ouvrent Elem-Atk (les attaques prennent l'élément du sort : Spark = attaques Foudre). Glacia et Marina ouvrent Elem-Def (jusqu'à -60 % de dégâts de cet élément avec 100 sorts).
- **Affinité** : chaque héros a une affinité (0 à 100) avec chaque Gardien. Elle monte quand il l'invoque (+5), lance sa magie (+1) ou gagne un combat avec lui (+1). Plus elle est haute, plus le Gardien arrive vite (jusqu'à 2,5 fois plus vite). Au départ, Kael et Pyra, Lyra et Glacia ont 25. L'affinité reste au héros quand on donne le Gardien à quelqu'un d'autre ; tant qu'ils sont séparés, elle baisse doucement (1 point tous les 3 combats) mais jamais sous la moitié de son meilleur niveau. Le tableau *Affinity* du menu Junction montre tout.
- **Ninefold** : le jeu de cartes de Ninefold est intégré. On défie les villageois qui ont une carte au-dessus de la tête (Brindlewood : Open ; Saltmere : Open, Same, Elemental). Collection, deck et Refine dans l'onglet *Cards*. Détails et ajout de futurs chapitres : `CARDS.md`.
- **Menu Story** : le résumé de l'histoire se remplit au fil de la partie (un paragraphe par étape, un onglet par chapitre), avec en bas ce qu'il faut faire ensuite. Le bouton Menu clignote quand un nouveau passage s'ajoute.
- **Menu Party** : on choisit un héros (portraits en haut) et on voit son sprite en grand, ses PV, son EXP, ses stats avec le bonus de junction en vert, sa Limit, ses Gardiens et sa magie.
- **Gardiens** : Pyra (renard de feu), Glacia (hibou de glace), Voltan (cerf de foudre, à libérer pendant le boss avec Draw !) et Marina (serpent des marées, chapitre 2). Pendant l'invocation, **tapoter l'écran** augmente la puissance (Boost, jusqu'à x2).
- **Limits** : quand un héros a moins de 30 % de PV, *Attack* devient *LIMIT!*
  - Kael, *Blade Rush* : taper quand la lumière passe dans la zone dorée (4 parfaits = coup final *Shard Break*).
  - Lyra, *Starfall* : taper les étoiles qui tombent.
  - Bram, *Quake Fist* : taper le plus vite possible.

## Commandes

- **Tactile** : toucher l'endroit où aller (le héros trouve le chemin tout seul), toucher un personnage ou un objet pour interagir.
- **Clavier** (Mac) : flèches pour marcher, Espace pour parler/valider, M pour le menu.
- Le jeu sauvegarde tout seul à chaque nouvelle zone, et aux cristaux de sauvegarde (qui soignent aussi).
- Menu > System > *Monsters: Off* coupe les combats aléatoires.

## Ajouter tes images Gemini

Tout est expliqué dans **ART-PROMPTS.md** : un prompt par image, avec le nom de fichier exact. Dépose les images dans `assets/` (png, jpg ou webp) : le jeu retire le fond blanc tout seul et remplace l'illustration provisoire. Tu peux les ajouter une par une.

## Mettre le jeu sur GitHub Pages

1. Crée un repo public (par exemple `samousse7/shardlight`).
2. Envoie tout le dossier en une seule fois (index.html, js/, assets/, sw.js, manifest.json, les icônes).
3. Settings > Pages > Deploy from branch > `main` / root.
4. Sur l'iPad : ouvre le lien dans Safari > Partager > *Sur l'écran d'accueil*. Après une première ouverture, le jeu marche **hors ligne**.

## Structure du code

| Fichier | Rôle |
|---|---|
| `js/engine.js` | boucle de jeu, écran, toucher/clavier, animations, particules, boutons |
| `js/audio.js` | effets sonores et musiques générés (aucun fichier audio) |
| `js/art.js` | chargement des images Gemini + illustrations provisoires peintes en code |
| `js/data.js` | héros, sorts, Gardiens, monstres, lieux et **tous les dialogues** |
| `js/state.js` | équipe, niveaux, Link, sauvegarde |
| `js/battle.js` | tout le combat |
| `js/maps.js` | les cartes (généré par `tools/build_maps.py`) |
| `js/tiles.js` | peinture des cartes : textures, arbres, maisons, montagnes, murs de grotte |
| `js/explore.js` | exploration, déplacement, lumières, dialogues, coffres, boutique |
| `js/menu.js` | menu (Party, Link, Items, System) |
| `js/main.js` | écran titre, intro, démarrage |

Pour changer un texte ou l'équilibrage (PV, dégâts), tout est dans `js/data.js`. Pour modifier une carte, édite `tools/build_maps.py` puis lance `python3 tools/build_maps.py` : il régénère `js/maps.js` et vérifie que chaque sortie, coffre et personnage est accessible.

## Idées pour la suite

- Chapitre 2 : *The Sunken Spire* (nouvelle zone, nouveaux Gardiens, nouveau boss).
- Un mini-jeu de cartes à collectionner dans les villages (le Triple Triad de FF8 avait beaucoup de succès).
- Équipement et boutique, plus de sorts (Cure+, Blizzard+…), Link d'élément (attaque de feu, défense de glace).
- Une vraie musique au piano : tu pourrais composer les thèmes, je les intègre.
