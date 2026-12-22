# Shardlight : repeindre les cartes avec Gemini

Les cartes du jeu sont peintes en code. Pour un rendu encore plus beau, Gemini peut **repeindre chaque carte entière** à partir d'une image de plan que j'ai exportée. Le jeu garde ses éléments vivants par-dessus (lumières, personnages, coffres, cristaux, guirlandes, eau qui scintille, brume).

C'est optionnel : sans image, le jeu utilise la version peinte en code.

## Étapes (pour chaque carte)

1. Ouvre Gemini avec le modèle d'images le plus récent, celui qui accepte une image en entrée.
2. Joins l'image de plan du dossier `gemini/` (par exemple `gemini/layout_village.jpg`).
3. Colle le **bloc commun** puis le **bloc de la carte** ci-dessous, et demande la résolution maximale.
4. Enregistre le résultat sous le bon nom dans `assets/` (png, jpg ou webp) :

| Plan à joindre | Format à demander | Fichier à enregistrer |
|---|---|---|
| `gemini/layout_village.jpg` | 3:2 | `assets/map_village.png` |
| `gemini/layout_cave1.jpg` | 4:3 | `assets/map_cave1.png` |
| `gemini/layout_cave2.jpg` | 4:3 | `assets/map_cave2.png` |
| `gemini/layout_cave3.jpg` | 1:1 | `assets/map_cave3.png` |
| `gemini/layout_forest.jpg` | 4:3 | `assets/map_forest.png` |
| `gemini/layout_world.jpg` | 4:3 | `assets/map_world.png` |
| `gemini/layout_coast.jpg` | 4:3 | `assets/map_coast.png` |
| `gemini/layout_port.jpg` | 3:2 | `assets/map_port.png` |
| `gemini/layout_spire1.jpg` | 4:3 | `assets/map_spire1.png` |
| `gemini/layout_spire2.jpg` | 4:3 | `assets/map_spire2.png` |
| `gemini/layout_spire3.jpg` | 1:1 | `assets/map_spire3.png` |

5. **Vérifie dans le jeu** : Menu > System > *Map check: On*. Les cases bloquées s'affichent en rouge. Si un mur, une maison ou un chemin a bougé par rapport au rouge, régénère l'image (ou redemande « keep the layout exactly identical, only change the painting style »). Remets *Map check: Off* ensuite.

Le jeu recadre tout seul : la bande sombre autour de certains plans sert juste à obtenir le bon format.

Ordre conseillé (le plus d'effet en premier) : village, les 3 étages de la grotte, forêt, carte du monde.

**Cartes qui changent avec l'histoire.** Le plan de la carte du monde montre la route de l'ouest dégagée, et celui de la Flèche 1F montre la grande salle à sec. Gemini peint donc l'état final : tant que l'éboulement n'est pas détruit, le jeu dessine les rochers par-dessus, et tant que la marée est haute, il recouvre la salle d'une eau transparente.

---

## Bloc commun (à coller à chaque fois)

> Repaint this image as a gorgeous, highly detailed hand-painted top-down JRPG map in 3/4 overhead view, in the style of modern HD remasters of 16-bit Final Fantasy and Octopath Traveler concept art: painterly brushwork, rich textures, soft ambient occlusion, gentle rim light, harmonious colours.
> IMPORTANT: use the attached image as an exact layout guide. Keep every path, building, tree, pond, river, wall, bridge, stair and object in exactly the same position, size and shape. Do not add, remove or move anything. Do not change the outline of paths, water or walls. Do not crop, zoom or rotate.
> Even, soft daylight with very soft shadows: the game adds its own night, darkness and lights.
> No characters, no animals, no text, no UI, no grid lines. The dark band at the edges, if any, is outside the map: paint it as more of the same surroundings.
> Same aspect ratio as the input, highest resolution.

## Bloc par carte

**Village** (`layout_village.jpg`, 3:2)
> A cozy medieval fantasy village: timber-framed cottages with detailed clay roof tiles and one thatched roof, a stone blacksmith forge with a glowing doorway, a worn cobblestone plaza around a giant violet crystal on a carved stone pedestal, a striped market stall full of colourful goods, wooden barrels, crates, flower beds, benches and iron lamp posts, a lily pond with reeds and stones, a stone well, dense lush trees with a few autumn-orange ones framing the village, wildflowers in the grass.

**Grotte, étage 1** (`layout_cave1.jpg`, 4:3)
> An old crystal mine cave: dark blue-grey rock walls seen in 3/4 view with strata, cracks and a few glowing ore specks; the flat dark areas are solid rock ceiling and must stay dark rock. Cave floor with gravel, small puddles and pebbles, glowing cyan and violet crystal clusters, wooden mine support beams, minecart rails with an old minecart full of crystals, crates and barrels, stalagmites, a small underground pool, a wooden rope lift, a stone stairway going down.

**Grotte, étage 2** (`layout_cave2.jpg`, 4:3)
> A deeper level of the same crystal mine: dark blue-grey rock walls in 3/4 view, an underground river running top to bottom crossed by two sturdy wooden bridges, gravel floor with puddles, glowing crystal clusters, wooden mine supports, minecart rails and a minecart, crates, barrels and stalagmites, stone stairs up and down. On the right, the cracked rock wall leading to a small hidden treasure room must still look like a wall, only with subtle cracks.

**Grotte, étage 3** (`layout_cave3.jpg`, 1:1)
> The deepest hall of a crystal cave: dark rock walls in 3/4 view, winding tunnels with glowing crystals, mine supports, crates and stalagmites, a resting spot with a wooden rope lift. At the top, a vast ancient chamber with a floor of large dark purple stone tiles veined with glowing magenta cracks and corrupted dark crystal growths around its edges.

**Forêt** (`layout_forest.jpg`, 4:3)
> An enchanted deep forest: towering oaks and pines with layered, overlapping canopies, mossy ground with ferns and fallen leaves, small glowing blue mushrooms, a winding dirt trail, a clear stream with smooth stones and small wooden plank bridges, a sunny clearing with soft light, a few rocks and a wooden signpost.

**Carte du monde** (`layout_world.jpg`, 4:3)
> A fantasy overworld map: rugged snow-capped mountain ranges, one vast dense round-canopy forest, bright green plains with gentle hills and small groves, a winding dirt road that leaves through a narrow mountain pass on the far left, a river with a wooden bridge flowing to a sandy coast and sparkling blue sea, a tiny village icon with a violet crystal, a small stone shrine, a dark cave entrance in the northern mountains, wooden signposts.

**Côte de Saltmere** (`layout_coast.jpg`, 4:3)
> A sunny seaside region seen from above: rugged snow-capped mountains framing the north and east, a dense round-canopy forest, bright green meadows with small hills and little groves of trees, a winding dirt coast road, a tiny fishing-town icon with colourful roofs on the left, golden sandy beaches and turquoise shallows fading into deep blue sea, a long narrow wooden causeway on posts running from the beach to a small sandy islet with a tall ancient stone lighthouse tower crusted with barnacles and seaweed, its lantern dark, wooden signposts.

**Saltmere** (`layout_port.jpg`, 3:2)
> A cheerful seaside fishing town: timber-framed cottages with blue, red and sand-coloured roofs and flower window boxes, a cobblestone square, a striped market stall with fish and shells, a long stone harbour quay along the water with mooring posts, coiled ropes, lobster pots, barrels and crates, iron lamp posts, wooden benches and flower beds, a row of trees along the top edge, two long wooden piers on posts reaching into calm turquoise-blue sea with gentle sparkles.

**Flèche engloutie, 1F** (`layout_spire1.jpg`, 4:3)
> Interior of an ancient sunken lighthouse temple reclaimed by the sea, in 3/4 view: walls of carved pale grey-green sea stone crusted with barnacles, coral and hanging seaweed; the flat dark areas are solid stone and must stay dark. Wet stone floors with sand drifts, shells, starfish and small tide pools. The vast central hall has a lower floor worn smooth by the tide, with damp sand, shells, seaweed and a few puddles, but no deep water (the game adds the water). Glowing aquamarine crystals, coral growths, broken columns, a stone stairway going up at the top.

**Flèche engloutie, 2F** (`layout_spire2.jpg`, 4:3)
> The second floor of the same sunken lighthouse temple: barnacle- and coral-crusted sea-stone walls in 3/4 view; the flat dark areas are solid stone and must stay dark. Winding corridors with wet stone floors, sand, shells and seaweed, a small seawater pool at the top left, glowing aquamarine crystal clusters, coral, broken columns, stone stairs up and down. At the bottom right, the wall between the two rooms must still look like a wall, only with subtle cracks.

**Flèche engloutie, 3F** (`layout_spire3.jpg`, 1:1)
> The top floor of the sunken lighthouse temple: barnacle-crusted sea-stone walls in 3/4 view; the flat dark areas are solid stone and must stay dark. A corridor with coral, shells and glowing aquamarine crystals leads up to a vast lantern chamber at the top, with a floor of large dark teal stone tiles veined with glowing aquamarine cracks, a small round pool of glowing seawater on its left and right, and dark corrupted crystal growths around its edges.

## Caler une image Gemini automatiquement

Gemini décale ou redimensionne souvent un peu l'image (parfois il change même le format, par exemple du 1:1 en 4:3). Le script suivant la recale sur le plan d'origine, remplit les bords manquants avec de la roche ou des arbres pris dans la même peinture, et l'enregistre au bon endroit :

```
python3 tools/align_gemini.py village chemin/vers/image_gemini.png
```

Il écrit `assets/map_village.jpg` (remplace `village` par `cave1`, `cave2`, `cave3`, `forest`, `world`, `coast`, `port`, `spire1`, `spire2` ou `spire3`). Lance ensuite le jeu et active **Menu > System > Map check** : les zones rouges (bloquées) doivent tomber sur les murs, les arbres et l'eau peints.

Déjà intégrées : toutes les cartes (village, grotte 1 à 3, forêt, carte du monde, côte, Saltmere, Flèche 1F à 3F).
