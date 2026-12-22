# Ninefold dans Shardlight

Le jeu de cartes Ninefold (repo samousse7/ninefold) est le jeu que tout le royaume joue. Les règles viennent directement de Ninefold : plateau 3x3, quatre valeurs par carte (A = 10), et les règles Open, Same, Plus, Same Wall, Combo, Elemental, Random et Sudden Death. Les niveaux d'IA vont de 1 (Novice) à 5 (Legendary).

## Comment ça marche dans le jeu

- Les joueurs ont une petite carte qui flotte au-dessus de la tête. En leur parlant : *Talk* (ou *Inn* / *Shop*) ou *Ninefold*. S'ils ont un « ! », ils parlent d'abord de l'histoire.
- On joue sa main de 5 (onglet **Cards** du Menu : les 5 plus fortes par défaut, ou un deck choisi).
- **Trade: One** : le gagnant prend une carte. Si l'adversaire gagne, il ne prend jamais une carte rare, et jamais si on a 5 cartes ou moins.
- Chaque joueur garde une **carte spéciale** (souvent la sienne) : elle apparaît une partie sur deux, et toujours après deux défaites contre lui.
- **Club** : battre une fois tous les joueurs d'une ville donne une carte de Gardien (Brindlewood : Pyra, Saltmere : Marina).
- Les monstres laissent parfois leur carte après un combat (8 %).
- **Refine** (comme le Card Mod de FF8) : transforme une carte en magie ou en objets.
- Nouvelle partie : 7 cartes de départ. Les anciennes sauvegardes les reçoivent aussi.

## Ajouter un chapitre (tout est dans `js/cards.js`)

1. **Cartes** : ajouter des lignes dans `CARD_DEFS` avec `ch: 3`. `lv` (1 à 10) fixe la force, les valeurs sont générées comme dans Ninefold. `art` : `{ mon: 'idDuMonstre' }`, `{ gf: 'idDuGardien' }` ou `{ spr: 'idDuPersonnage' }`. `mod` : ce que donne Refine (`{ spell: 'aqua', n: 20 }` ou `{ item: 'potion', n: 1 }`). `rare: true` pour les cartes qu'on ne peut ni perdre ni raffiner.
2. **Région** : ajouter (ou compléter) une entrée dans `CARD_REGIONS` avec ses règles, la règle d'échange et le prix du club. Lumen City est déjà prête pour le chapitre 3 (Plus, Combo, Random, Sudden Death ; prix : la carte de Kael).
3. **Joueurs** : une entrée dans `CARD_PLAYERS`, avec la même clé que l'`id` du PNJ sur la carte, sa région, son niveau d'IA, sa réserve de cartes (`pool`), ses cartes spéciales (`rares`, avec `'carte:flag'` pour en débloquer une après un moment de l'histoire), et ses phrases (`hi`, `win`, `lose`).
4. L'album affiche les cartes d'un chapitre dès que `S.flags.ch3` est vrai.

Les cartes des héros (Kael, Lyra, Bram) sont déjà définies pour le tournoi de Lumen City.
