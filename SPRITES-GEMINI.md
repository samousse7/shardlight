# Shardlight : sprites haute résolution avec Gemini

Les personnages du jeu sont en pixel art. Par défaut ils font environ 45 pixels de haut et sont dessinés en code. Avec une planche Gemini par personnage, ils passent à environ **90 pixels de haut** (4 fois plus de détails), toujours en vrai pixel art net.

## Étapes (une planche par personnage)

1. Ouvre un **nouveau chat Gemini** pour chaque personnage.
2. Joins l'image de référence du personnage : `gemini/sprite_<nom>.png` (le sprite actuel, pour garder la même tenue et les mêmes couleurs).
3. Colle le **bloc héros** (Kael, Lyra, Bram) ou le **bloc habitants**, puis la ligne du personnage.
4. Envoie l'image à Claude, ou lance toi-même : `python3 tools/make_sprites.py kael planche.png`. Le script découpe les poses, retire le fond blanc, ramène le personnage à ~90 px, unifie la palette, nettoie le contour et écrit `assets/spr/kael_front.png`, etc.

Si des poses se touchent ou sortent de la grille, réponds dans le même chat : « Same sheet, but with much more empty space between the poses. »

## Bloc héros (grille 3 x 3, 9 poses)

```
Create a pixel-art character sprite sheet for an HD-2D fantasy RPG, in the style of the detailed character sprites in modern HD-2D games. Show ONE character 9 times in a 3 x 3 grid, with lots of empty space between the poses so they never touch. Same character, same size and same scale in every pose, full body, feet flat on the ground line of each row.
Row 1: standing facing the viewer; standing seen from behind; standing facing left in profile.
Row 2: walking to the left mid-stride; battle-ready stance facing left holding the weapon; attacking to the left.
Row 3: casting a spell facing left with one hand raised; victory pose facing left with the weapon raised high; kneeling on one knee, exhausted, facing left.
Style: detailed pixel art with crisp square pixels (each character about 90 pixels tall), clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette, about 3.5 heads tall. Pure flat white background, no shadows, no ground, no text, no labels, no grid lines, no magic effects or particles.
Keep the design of the attached reference sprite (same hair, outfit and colours) but with much more detail. Square 1:1 image.
```

| Planche | Ligne à ajouter |
|---|---|
| Kael | The character: Kael, a 17-year-old swordsman with spiky swept-back silver-white hair and blue eyes, steel breastplate with one steel shoulder guard, royal-blue tunic and a blue tabard with white trim, brown belt with a gold buckle, short white cape with a blue lining, dark grey trousers, brown boots, dark gloves, and a sword with a glowing ice-blue crystal blade. |
| Lyra | The character: Lyra, a 16-year-old starcaller mage with long straight platinum-blonde hair and a small gold star hair clip, violet eyes, long white mage robe with a violet capelet trimmed in gold, violet sash, gold star emblem on her chest, violet boots, and a wooden staff topped with a golden crescent moon holding a glowing violet star. Her attack is a staff swing. |
| Bram | The character: Bram, a big broad-shouldered 19-year-old martial artist with warm brown skin, black topknot tied with an orange cord, shaved sides, short black beard, sleeveless orange gi with a V-neck, dark green sash, baggy brown trousers, white forearm wraps and brass knuckle gauntlets, brown sandals. He fights with his fists: his attack is a punch and his victory pose is a raised fist. |

## Bloc habitants (grille 2 x 2, 4 poses)

```
Create a pixel-art character sprite sheet for an HD-2D fantasy RPG, in the style of the detailed character sprites in modern HD-2D games. Show ONE character 4 times in a 2 x 2 grid, with lots of empty space between the poses so they never touch. Same character, same size and same scale in every pose, full body.
Top row: standing facing the viewer; standing seen from behind.
Bottom row: standing facing left in profile; walking to the left mid-stride.
Style: detailed pixel art with crisp square pixels (each character about 90 pixels tall), clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette, about 3.5 heads tall. Pure flat white background, no shadows, no ground, no text, no labels, no grid lines.
Keep the design of the attached reference sprite (same hair, outfit and colours) but with much more detail. Square 1:1 image.
```

| Planche | Ligne à ajouter |
|---|---|
| Elder Maren | The character: Elder Maren, a kind old village elder with a long white beard, white hair under a brown hooded mantle, deep green robe with gold trim and a gold sash, holding a wooden staff with a small glowing green crystal. |
| Pip | The character: Pip, a cheerful 8-year-old boy with small child proportions, messy bright orange hair, aviator goggles with light-blue lenses on his forehead, yellow scarf, blue tunic, brown belt, brown shorts and boots. |
| Hilda | The character: Hilda, the village blacksmith, a strong woman with short black hair under a red bandana, cream shirt with rolled-up sleeves, thick brown leather apron, dark trousers and boots, holding a smith's hammer. |
| Old Tobin | The character: Old Tobin, a retired miner with a bushy grey beard, a yellow mining helmet with a small lamp, a brown work jacket over blue overalls, brown boots, holding a pickaxe. |
| Mira | The character: Mira, a young travelling potion merchant with warm tan skin, dark hair under a teal headscarf, gold hoop earrings, magenta blouse, golden sash, long plum skirt and brown boots. |

### Habitants du chapitre 2

Leurs images de référence (`gemini/sprite_rourke.png`, etc.) sont plus approximatives : elles servent pour les couleurs et les proportions. Utilise le bloc habitants en remplaçant l'avant-dernière ligne par :

```
Use the attached reference sprite for the colours and proportions, but follow the description below for the outfit, with much more detail. Square 1:1 image.
```

| Planche | Ligne à ajouter |
|---|---|
| Captain Rourke | The character: Captain Rourke, a big broad-shouldered old sea captain with a bushy grey beard, weathered tan skin and blue eyes, a navy-blue captain's hat with a gold anchor badge, a long navy-blue double-breasted sea coat with gold buttons and gold epaulettes, a brown belt with a gold buckle, dark grey trousers and tall dark brown boots. |
| Nell | The character: Nell, a cheerful 8-year-old girl with small child proportions, long bright copper-orange hair with a yellow ribbon, green eyes and freckles, a cream blouse, a blue pinafore dress and brown boots. |
| Gwen | The character: Gwen, a warm, friendly innkeeper woman with auburn hair in a bun under a cream kerchief, a red dress with rolled-up sleeves, a long white apron over a brown skirt, and dark boots. |
| Dorran | The character: Dorran, a weathered fisherman who runs the town shop, with warm tan skin, short brown hair under a blue knit sailor cap, short stubble, a cream shirt with rolled-up sleeves, a brown belt, navy trousers and black boots. |
| Hooded Stranger | The character: the Hooded Stranger, a tall slim mysterious figure in a long dark purple hooded cloak that hides the face in deep shadow except for two small glowing magenta eyes, glowing violet trim along the cloak's edges, a violet sash, dark boots, hands hidden in the sleeves. Mysterious but not scary for a child. |

Puis : `python3 tools/make_sprites.py rourke planche.png` (ou `nell`, `gwen`, `dorran`, `hooded`).
