# Olympien (ex-NP7) — sans dépendance OpenAI

Cette version supprime la dépendance obligatoire à l'API OpenAI. Aucun `OPENAI_API_KEY` n'est nécessaire.

Fonctions : accueil, calories/macros restantes, repas, sport avec estimation MET, poids, historique, IA locale, aliments personnalisés, stockage local.

Render : Build `npm install` / Start `npm start`.

L'« IA locale » n'est pas ChatGPT : elle interprète des phrases simples avec une base d'aliments embarquée. Les valeurs nutritionnelles sont des moyennes et des estimations.


## V6 — base nutritionnelle renforcée
Ciqual 2025 couvre 3 484 aliments et 74 constituants. NP7 ajoute une base locale enrichie et une recherche de produits Open Food Facts. Les données collaboratives peuvent être incomplètes; vérifier les valeurs officielles pour les produits précis.


## V7 — Ciqual 2025 intégrée
La base officielle fournie par l'utilisateur est intégrée sous `public/data/ciqual2025.json` : 3 484 aliments, avec énergie, protéines, glucides et lipides pour 100 g. La recherche nutritionnelle utilise cette base en priorité.

## V9 — restaurants_france.json
La base restaurants est externalisée dans `public/data/restaurants_france.json`. Le moteur de l'IA locale la charge au démarrage et recherche d'abord les produits de cette base avant les autres méthodes. La base fournie est un catalogue de référence non exhaustif; les valeurs marquées « estimation » doivent être vérifiées avec la source officielle de l'enseigne lorsqu'elle est disponible.

## V10 — base restaurants élargie
Ajout d'enseignes et produits supplémentaires (Pizza Hut, Buffalo Grill, Brioche Dorée, PAUL, Starbucks, Pokawa, Big Fernand, Les Burgers de Papa, Chicken Street, Chamas Tacos, Tacos Avenue, Nabab Kebab, Pret A Manger, EXKi, Pomme de Pain, La Mie Câline, Sushi Shop, Pitaya, Columbus Café). Ajout d'un fallback d'estimation pour burger, pizza, tacos, kebab, poke, sushi, sandwich et frites lorsque la fiche exacte n'est pas trouvée.

## V11 — valeurs officielles
Mise à jour de plusieurs produits avec les valeurs nutritionnelles par portion publiées sur les sites officiels de McDonald's France et Burger King France. Les autres entrées restent identifiées comme estimations tant qu'une source officielle n'a pas été vérifiée.

## V12 — extension des données officielles
Ajout de nombreuses valeurs nutritionnelles officielles Quick France issues de la déclaration nutritionnelle valable à partir du 9 juin 2026. Les autres entrées restent estimées tant qu'une source officielle n'a pas été vérifiée.

## V13 — moteur de reconnaissance restaurants corrigé
- Normalisation robuste : accents, apostrophes, casse, ponctuation et espaces.
- Alias enseignes : McDo/Macdo/McDonald's, BK/Burger King, O'Tacos/O Tacos, Domino's, etc.
- Reconnaissance au milieu d'une phrase naturelle (« j'ai mangé un Big Mac chez McDo »).
- Gestion de quantités (« 2 Big Mac »).
- Priorité à la fiche restaurant explicitement mentionnée.
- Fonction de test navigateur : `testNP7Restaurant("j'ai mangé un Big Mac chez McDo")`.

## V14 — correction définitive de reconnaissance
Correction du problème de portée JavaScript qui empêchait le moteur V13 de voir `RESTAURANTS_JSON`. Le Big Mac dispose en plus d'une reconnaissance directe de secours afin que « Big Mac », « j'ai mangé un Big Mac », « McDo Big Mac » et formulations similaires utilisent bien la fiche McDonald's au lieu de la valeur par défaut.

## V15 — design mobile et animations
- Splash screen NP7 à l'ouverture.
- Barre de navigation fixe en bas avec icônes.
- Animation lors du changement d'onglet.
- Effets de pression sur les boutons.
- Animation de célébration avec confettis lorsque le texte d'objectif atteint est détecté.
- Design mobile-first, cartes arrondies et effets de profondeur.


## Interface v2

Interface refaite d'après la maquette « Ton objectif. Notre priorité. ».

| Fichier | Rôle |
|---|---|
| `index.html` | Structure des écrans + logique de calcul (base d'aliments, parseur de repas, scanner, Supabase) |
| `np7.css` | Tous les styles (thèmes clair/sombre via variables CSS) |
| `np7-nlp.js` | Reconnaissance : 400+ aliments, nombres dits à l'oral, mesures (cuillères, verres…), recherche Ciqual, 83 sports |
| `np7-ui.js` | Navigation, anneau, sport, eau, voix, connexion au premier lancement, paramètres, export/import |
| `sw.js` | Mode hors ligne (réseau d'abord pour le code, cache d'abord pour les données Ciqual) |

Les données se chargent depuis `public/data/` (GitHub Pages) ou `/data/` (serveur Node).
Les anciens workflows qui réécrivaient `index.html` à chaque push ont été supprimés.


## Olympien — nouvelle direction artistique
NP7 devient **Olympien**. Palette tirée du logo (triangle et temple) : marbre `#E6E7E3`, ardoise `#7B94A9`, ardoise profonde `#3E5468`, bronze `#5A443B`, nuit de l'Olympe `#0B1118` (mode sombre) et or de la foudre `#D8B45C` (accents).
Typographies hébergées localement dans `vendor/fonts/` (Cinzel pour les titres et le logo, Inter pour l'interface, licence SIL OFL). Nouveau logo vectoriel (`#i-olympien` dans `index.html`) et nouvelles icônes d'appli. Les clés de stockage internes (`NP7V4`…) et le format d'export (`app:'NP7'`) sont conservés pour ne perdre aucune donnée.

## Base restaurants 4.2
136 enseignes et 1 050 plats, dont 299 valeurs officielles ou calculées d’après elles et 751 estimations (`public/data/restaurants_france.json`). Ajout de 20 enseignes (Bistro Régent, Au Bureau, Poivre Rouge, La Pataterie, Fresh Burritos, Factory & Co, Waffle Factory, Amorino, Steak 'n Shake, Holly's Diner, Indiana Café, Il Ristorante, Volfoni, Big Mamma, Eat Sushi, Bchef, Pizza Cosy, Le Kiosque à Pizzas, Patàpain, Master Poulet) et de plats chez McDonald's, Burger King, KFC, Subway, Domino's, Pizza Hut, Five Guys, Sushi Shop et PAUL. Toutes ces nouvelles valeurs sont des **estimations** à remplacer par les données officielles des enseignes.
Un plat peut porter `"requireRestaurant": true` : il n'est reconnu que si l'enseigne est citée (frites, cookie, cheeseburger…). Le moteur ne compte plus deux fois un plat dont le nom en contient un autre (« double whopper » ≠ « whopper »).
