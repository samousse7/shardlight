# Shardlight : prompts Gemini pour les illustrations

Le jeu cherche chaque image dans le dossier `assets/`. Dès qu'un fichier existe avec le bon nom, il remplace l'illustration provisoire. Sinon le jeu garde la version peinte en code. Tu peux donc remplacer les images une par une.

**À quoi servent ces images ?** Les cartes vues de dessus (village, carte du monde, forêt, grottes) sont peintes en code. Pour les repeindre entièrement avec Gemini, suis **GEMINI-MAPS.md** (6 images, une par carte). Les **personnages** sont maintenant des sprites en pixel art dessinés en code (sur la carte et en combat). Pour leurs **portraits de dialogue** peints façon anime, suis **PORTRAITS.md**. Ce fichier-ci sert pour les **monstres**, les **Gardiens** et les **décors de combat**.

**Règles pour que ça marche bien**

- Nom exact du fichier, en minuscules : `assets/hero_kael.png` (le jeu accepte aussi `.jpg` et `.webp`).
- **Personnages, monstres et Gardiens : fond blanc pur, rien d'autre.** Le jeu retire le blanc tout seul et recadre l'image. Pas d'ombre au sol, pas de cadre, pas de texte.
- **Héros et habitants regardent vers la gauche.** Monstres et boss regardent vers la droite. Les Gardiens regardent vers la gauche.
- **Décors : format paysage 16:9**, sans personnage, avec un sol dégagé sur le tiers bas de l'image (c'est là que les persos marchent et se battent).
- Si Gemini ajoute une ombre grise ou un sol, redemande « on a pure white background, no ground, no shadow ».

**Bloc de style à coller au début de chaque prompt** (pour que tout le jeu ait le même rendu) :

> High-quality 2D JRPG illustration, modern Square Enix key-art feel, painterly anime style, clean confident line art, soft cel shading with rich rim lighting, vibrant but harmonious colors, highly detailed, original character design.

---

## Décors de combat (16:9, sans personnage)

| Fichier | Prompt (après le bloc de style) |
|---|---|
| `bg_title.png` | Wide 16:9 fantasy night landscape. A huge glowing pale-blue crystal shard floats above a dark mountain valley, aurora in green, blue and violet across a starry sky, pine forests in silhouette. Magical, calm, epic. No characters, no text. |
| `bg_plains.png` | Wide 16:9 side-view scene of green rolling plains on a sunny day, a dirt road leading into the distance, blue mountains on the horizon, a few round trees, fluffy white clouds, wildflowers in the grass. The road and grass fill the bottom third of the image, empty. No characters, no text. |
| `bg_forest.png` | Wide 16:9 side-view scene of an enchanted forest path in golden afternoon light. Tall trees, god rays through the canopy, small glowing blue mushrooms, ferns. A wide dirt path crosses the whole bottom third of the image, empty. No characters, no text. |
| `bg_cave_gate.png` | Wide 16:9 side-view scene at dusk: a rocky cliff with a big cave entrance glowing purple from inside, purple and cyan crystal clusters around it, pine trees on the left, teal sky. Rocky ground fills the bottom third, empty and walkable. No characters, no text. |
| `bg_cave_depths.png` | Wide 16:9 side-view scene inside a deep underground cave. Dark blue rock, stalactites, clusters of glowing cyan and violet crystals, a thin underground pool reflecting the light. Rocky floor across the bottom third, empty. No characters, no text. |
| `bg_boss_hall.png` | Wide 16:9 side-view scene of an ancient underground hall. Carved stone pillars, a gigantic corrupted magenta-black crystal at the back with glowing pink veins, cracks of pink light running across the floor. Ominous and grand. Floor across the bottom third, empty. No characters, no text. |

## Héros et habitants

Remplacés par les sprites en pixel art. Les portraits de dialogue sont dans **PORTRAITS.md** (fichiers `assets/face_<nom>.png`).

## Monstres (face à DROITE, fond blanc)

| Fichier | Prompt (après le bloc de style) |
|---|---|
| `enemy_mossblob.png` | Cute fantasy monster, facing right, on a pure white background, no shadow. A round green slime covered in moss tufts with a tiny red-and-white mushroom on top, big shiny eyes, mischievous smile. |
| `enemy_gloombat.png` | Cute but spooky fantasy monster, facing right, wings spread, on a pure white background, no shadow. A round purple bat with big membrane wings, glowing yellow eyes, two little fangs. |
| `enemy_frostimp.png` | Fantasy monster, full body, facing right, on a pure white background, no shadow. A small mischievous blue imp with ice-crystal horns, pointy ears, wide toothy grin, a tail ending in an ice shard, holding a jagged ice crystal like a dagger. |
| `enemy_shardbeetle.png` | Fantasy monster, side view facing right, on a pure white background, no shadow. A large dark beetle whose shell is made of purple and cyan crystal spikes, glowing pink eyes, curved mandibles. |
| `boss_colossus.png` | Huge fantasy boss monster, full body, facing right, on a pure white background, no shadow. The Hollow Colossus: a giant golem of dark grey stone with magenta crystal growths on its shoulders, a glowing pink crystal core in its chest with cracks of light spreading out, massive arms, small head with glowing red eyes. Menacing and powerful. |

## Gardiens (invocations, face à GAUCHE, fond blanc)

| Fichier | Prompt (après le bloc de style) |
|---|---|
| `guardian_pyra.png` | Majestic summon creature, full body, facing left, on a pure white background, no shadow. Pyra, Fox of Embers: a graceful orange fox with three tails made of living fire, glowing golden eyes, sparks and embers around it. |
| `guardian_glacia.png` | Majestic summon creature, facing the viewer slightly left, wings fully spread, on a pure white background, no shadow. Glacia, Owl of the Frozen Star: a white snowy owl with wings of sharp ice-crystal feathers, a small crown of ice, glowing cyan eyes. |
| `guardian_voltan.png` | Majestic summon creature, full body, facing left, on a pure white background, no shadow. Voltan, Stag of Storms: a deep indigo stag with antlers made of crackling yellow lightning, glowing eyes, small sparks running along its back. |

---

**Combien d'images ?** 21 au total : 6 décors de combat, 3 héros, 5 habitants, 5 monstres, 3 Gardiens (le boss compte dans les monstres).

**Astuce cohérence** : génère d'abord Kael, puis donne son image à Gemini pour les deux autres héros avec « same art style as this image ». Pareil pour les monstres.

## Ornements du menu (Gemini)

Joindre `gemini/ornaments_ref.png`, puis :

```
Repaint this sheet as three high-quality ornamental decorations for the menu frame of a fantasy JRPG, in the style of polished HD-2D game interfaces: gilded gold and bronze metal engraved with tribal patterns (flowing koru spirals, tapered blade-like curves, small dots), with small glowing teal-to-violet crystals set into the metal.
Keep exactly the same three separate elements, in the same positions, shapes and sizes: top left, the bracket for the TOP-LEFT corner of a frame (the spiral with the crystal sits in the corner, the two arms run right and down); in the middle, the wide symmetrical crest with a crystal in the centre; at the bottom, a long thin horizontal border strip with a small repeating pattern that tiles seamlessly.
Pure flat white background, lots of empty space between the three elements, crisp clean edges, soft metallic shading with light from the top left. No drop shadows, no frame, no text, nothing else. Square 1:1 image.
```

Déjà fait : la planche de Gemini est dans `gemini/sheets/ornaments.jpg`.

Puis : `python3 tools/make_ornaments.py planche.jpg`. Il écrit `assets/ui/orn_corner.png`, `orn_crest.png` et `orn_strip.png`, que le menu utilise à la place des ornements dessinés.
