# Shardlight : monstres en pixel art avec Gemini

Les 10 monstres des chapitres 1 et 2 peuvent passer en pixel art détaillé, dans le même style que les héros. 4 images Gemini suffisent : 2 planches de 4 monstres, et une image par boss.

## Étapes

1. Nouveau chat Gemini pour chaque image.
2. Joins l'image de référence (dossier `gemini/`) : `monsters1_ref.png`, `monsters2_ref.png`, `colossus_ref.png` ou `warden_ref.png`.
3. Colle le prompt correspondant.
4. Envoie l'image à Claude, ou lance : `python3 tools/make_sprites.py monsters1 image.png` (ou `monsters2`, `colossus`, `warden`). Ajoute `--flip mossblob,gloombat` si des monstres regardent vers la gauche. Le script écrit `assets/spr/enemy_<nom>.png` et `assets/spr/boss_<nom>.png`, et le jeu les utilise automatiquement.

## Planche 1 : monstres du chapitre 1 (référence `monsters1_ref.png`)

```
Create a pixel-art monster sprite sheet for an HD-2D fantasy RPG battle screen, in the style of the detailed enemy sprites in modern HD-2D games. Show FOUR different monsters in a 2 x 2 grid, one per cell, in the same order as the attached reference image, with lots of empty space between them so they never touch. Every monster faces RIGHT (three-quarter view toward the right), full body, in a battle-ready pose.
Style: detailed pixel art with crisp square pixels, clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette, a little cute but clearly dangerous. Keep each monster's concept and colours from the reference, but make them far more detailed and impressive. Pure flat white background, no shadows, no ground, no text, no labels, no grid lines, no magic effects. Square 1:1 image.
Top left: Mossblob, a round green slime covered in soft moss, with a red-and-white mushroom cap on top and big friendly eyes.
Top right: Gloom Bat, a purple bat with wide ragged wings, glowing yellow eyes and tiny fangs.
Bottom left: Frost Imp, a small blue ice imp with crystal horns, an icy tail and a jagged ice-crystal claw.
Bottom right: Shard Beetle, a dark armoured beetle whose shell bristles with glowing purple and cyan crystals, with glowing pink eyes.
```

## Planche 2 : monstres du chapitre 2 (référence `monsters2_ref.png`)

```
Create a pixel-art monster sprite sheet for an HD-2D fantasy RPG battle screen, in the style of the detailed enemy sprites in modern HD-2D games. Show FOUR different monsters in a 2 x 2 grid, one per cell, in the same order as the attached reference image, with lots of empty space between them so they never touch. Every monster faces RIGHT (three-quarter view toward the right), full body, in a battle-ready pose.
Style: detailed pixel art with crisp square pixels, clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette, a little cute but clearly dangerous. Keep each monster's concept and colours from the reference, but make them far more detailed and impressive. Pure flat white background, no shadows, no ground, no text, no labels, no grid lines, no magic effects. Square 1:1 image.
Top left: Tide Crab, a big coral-red crab with huge claws, barnacles and seaweed on its shell, and eyes on stalks.
Top right: Sea Wisp, a glowing translucent cyan jellyfish spirit with a bright white core and long trailing tendrils, floating.
Bottom left: Barnacle Brute, a hulking grey rock golem covered in barnacles, with huge encrusted fists and glowing yellow eyes.
Bottom right: Siren Eel, a long purple-blue sea eel rising in an S-curve, with a flowing magenta fin crest like hair and glowing pink eyes, singing.
```

## Boss du chapitre 1 (référence `colossus_ref.png`)

```
Create one large pixel-art boss monster sprite for an HD-2D fantasy RPG battle screen, in the style of the detailed boss sprites in modern HD-2D games. The boss faces RIGHT (three-quarter view toward the right), full body, filling most of the image, menacing and impressive.
Style: detailed pixel art with crisp square pixels, clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette. Keep the concept and colours of the attached reference, but make it far more detailed, imposing and beautiful. Pure flat white background, no shadows, no ground, no text, no labels, no magic effects. Square 1:1 image.
The boss: the Hollow Colossus, a towering golem of dark grey stone with a cracked chest where a pink crystal heart glows, bright pink light leaking through the cracks, purple crystals jutting from its shoulders and head, massive stone fists, glowing magenta eyes, and faint yellow lightning trapped inside the cracks.
```

## Boss du chapitre 2 (référence `warden_ref.png`)

```
Create one large pixel-art boss monster sprite for an HD-2D fantasy RPG battle screen, in the style of the detailed boss sprites in modern HD-2D games. The boss faces RIGHT (three-quarter view toward the right), full body, filling most of the image, menacing and impressive.
Style: detailed pixel art with crisp square pixels, clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette. Keep the concept and colours of the attached reference, but make it far more detailed, imposing and beautiful. Pure flat white background, no shadows, no ground, no text, no labels, no magic effects. Square 1:1 image.
The boss: the Drowned Warden, a colossal armoured sea serpent coiled around a giant dark purple crystal, with scales of teal and cyan sea-glass plates, a crown of red coral spikes, glowing cyan eyes, a fanged jaw, and kelp hanging from its coils.
```

Si Gemini fait regarder les monstres vers la gauche, pas grave : Claude les retourne. Si des monstres se touchent, réponds : « Same sheet, but with much more empty space between the monsters. »

## Les 4 Gardiens (référence `guardians_ref.png`)

Converti avec `python3 tools/make_sprites.py guardians image.png` (ajoute `--flip marina` si l'un d'eux regarde vers la droite).

```
Create a pixel-art sprite sheet of four legendary guardian creatures (summons) for an HD-2D fantasy RPG, in the style of the detailed summon and boss sprites in modern HD-2D games. Show FOUR creatures in a 2 x 2 grid, one per cell, in the same order as the attached reference image, with lots of empty space between them so they never touch. Every creature faces LEFT (three-quarter view toward the left), full body, in a proud, majestic pose.
Style: detailed pixel art with crisp square pixels, clean dark outlines, rich hue-shifted shading with soft light from the top left, limited palette, majestic and beautiful, elegant rather than cute. Keep each creature's concept and colours from the reference, but redesign them to be far more detailed, graceful and impressive. Pure flat white background, no shadows, no ground, no glow or aura around them, no text, no labels, no grid lines. Square 1:1 image.
Top left: Pyra, Fox of Embers, an elegant fox spirit with orange-red fur, glowing ember markings, and several tails made of living flame.
Top right: Glacia, Owl of the Frozen Star, a majestic snowy owl with wings spread wide, feathers edged with ice crystals, a crown of ice shards, and deep blue eyes.
Bottom left: Voltan, Stag of Storms, a powerful deep-blue stag with huge antlers made of crackling yellow lightning and a mane like a storm cloud.
Bottom right: Marina, Serpent of the Tides, a graceful sea serpent made of translucent blue water, with flowing fins and a white pearl on her forehead.
```
