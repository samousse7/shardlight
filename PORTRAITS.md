# Shardlight : portraits de dialogue (Gemini)

Dans le jeu, les personnages sont maintenant des **sprites en pixel art** (comme dans Final Fantasy Resonance). Ils sont dessinés en code, et peuvent passer en haute résolution avec **SPRITES-GEMINI.md**. Gemini sert seulement pour les **portraits peints façon anime** qui s'affichent dans les dialogues et les menus. Sans portrait, le jeu affiche un gros plan en pixel art du personnage.

## Étapes

1. Ouvre Gemini et démarre un **nouveau chat pour chaque personnage**.
2. Joins l'image de référence du personnage (dossier `gemini/`, par exemple `gemini/sprite_kael.png`). Elle montre le sprite de face et de profil, pour que Gemini garde les mêmes couleurs et la même tenue.
3. Colle le **bloc commun**, puis la ligne du personnage.
4. Enregistre l'image sous le nom indiqué dans `assets/` (par exemple `assets/face_kael.png`), ou envoie-la à Claude.

## Bloc commun

```
Create a character portrait for a fantasy JRPG, in the style of the painted anime portraits used in modern HD-2D RPGs: painterly anime illustration, clean confident line art, soft cel shading with painted highlights, rich colours, gentle rim light. Head and shoulders only (a bust), body turned slightly to the left, looking at the viewer. Plain pure white background, no shadow, no text, no frame, no border. Match the attached pixel-art sprite exactly: same hair colour and hairstyle, same outfit and colours. This is an original character. Square 1:1, highest resolution.
```

## Personnages

| Fichier | Référence | Ligne à ajouter |
|---|---|---|
| `face_kael.png` | `sprite_kael.png` | Kael, a 17-year-old swordsman: spiky swept-back silver-white hair with a few strands over his forehead, bright blue eyes, determined but friendly expression. Steel breastplate with a single steel shoulder guard, deep royal-blue tunic, short white cape with a blue lining, the glowing ice-blue crystal hilt of his sword over his shoulder. |
| `face_lyra.png` | `sprite_lyra.png` | Lyra, a 16-year-old starcaller mage: long straight platinum-blonde hair with parted bangs and a small gold star hair clip, large violet eyes, warm gentle smile. White mage robe with a violet capelet trimmed in gold and a small gold star emblem on her chest, holding a wooden staff topped with a golden crescent moon cradling a glowing violet star. |
| `face_bram.png` | `sprite_bram.png` | Bram, a big, broad-shouldered 19-year-old martial artist with warm brown skin: black hair tied in a topknot with an orange cord, shaved sides, thick eyebrows, short black beard, confident grin. Sleeveless orange gi with a V-neck, dark green sash, white cloth wraps on his forearms and brass knuckle gauntlets, one fist raised. |
| `face_elder.png` | `sprite_elder.png` | Elder Maren, the kind old village elder: long flowing white beard, white hair under a brown hooded mantle, gentle smile with eyes closed, deep green robe with gold trim, holding a wooden staff with a small glowing green crystal. |
| `face_pip.png` | `sprite_pip.png` | Pip, a cheerful 8-year-old village boy: messy bright orange hair, green eyes, freckles, aviator goggles with light-blue lenses pushed up on his forehead, yellow scarf, blue tunic, big excited grin. |
| `face_hilda.png` | `sprite_hilda.png` | Hilda, the village blacksmith, a strong woman in her thirties: short black hair under a red bandana, green eyes, confident smirk, cream shirt with rolled-up sleeves, thick brown leather apron, a smith's hammer resting on her shoulder, a smudge of soot on her cheek. |
| `face_tobin.png` | `sprite_tobin.png` | Old Tobin, a retired miner in his sixties: short grey hair, bushy grey beard and eyebrows, kind wrinkled face, yellow mining helmet with a small lamp, brown work jacket over blue overalls, a pickaxe over his shoulder. |
| `face_mira.png` | `sprite_mira.png` | Mira, the travelling potion merchant, a young woman with warm tan skin: dark hair mostly hidden under a teal headscarf, plum-coloured eyes, gold hoop earrings, playful smile, magenta blouse with a golden sash, holding up a small glowing potion bottle. |

Si Gemini ajoute un décor ou une ombre, réponds dans le même chat : « Same portrait on a pure white background, nothing else. »
