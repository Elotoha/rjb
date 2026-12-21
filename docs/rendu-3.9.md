# Rendu de Veille 3.9

## Mesures comparatives

Pour les huit vues retenues ensemble, le moteur soumet environ **68 % de triangles en moins** et effectue **52 % d’appels de rendu en moins** qu’en 3.8. Une image peut inclure plusieurs passes de rendu, notamment celles de l’arme et des ombres. Ces nombres ne permettent pas de déduire le gain en images par seconde sur un téléphone.

| Vue | Appels 3.8 | Appels 3.9 | Triangles 3.8 | Triangles 3.9 |
| --- | ---: | ---: | ---: | ---: |
| Départ | 552,5 | 227,5 | 316 253 | 99 897 |
| Place | 317 | 154,5 | 214 555 | 64 342 |
| Rue basse | 450 | 162,5 | 280 970 | 98 990 |
| Monastère | 183 | 109 | 202 154 | 39 522 |
| Maintenance | 159 | 81 | 53 832 | 27 728 |
| Vivarium | 62 | 61 | 58 278 | 27 372 |
| Complexe oublié | 145,5 | 84 | 39 810 | 20 755 |
| Hospice | 87,5 | 53,5 | 122 168 | 31 362 |

La comparaison utilise Chromium avec WebGL logiciel, en 844 × 390, sur la première carte, profil Élevé et portes fermées. Pour chaque position, deux images stabilisent le rendu puis quatre images alimentent les moyennes. La simulation est figée uniquement dans la copie de test pour reproduire les mêmes emplacements. Le profil de référence est celui du commit `7f49481`.

## Reproduire les essais

Depuis la racine du dépôt, après `npm ci`, lancer `node render.test.cjs` puis `node sim.test.cjs`. Pour les compteurs WebGL, installer Playwright pour Python et Chromium, puis exécuter `python docs/benchmark.py`. Le script utilise les fichiers locaux et n’écrit pas dans le jeu. Il peut aussi être lancé depuis la racine de la version 3.8 en indiquant le chemin du script de la 3.9.

Sur téléphone, parcourir la même zone dans chaque profil pendant quelques secondes. Ouvrir **Pause → Réglages** pour consulter la cadence récente, la résolution 3D et le profil. Pour comparer les profils manuels, désactiver la case Économie batterie. La cadence affichée correspond à la dernière fenêtre complète d’environ 1,5 seconde de jeu.

## Choix de rendu

- Les murs masquent les objets dont les limites projetées sont entièrement cachées. Dans les neuf sous-sols, le calcul tient compte des trois passages centraux, de la levée de chaque porte et du passage bas de 39 cm.
- En profil Élevé, les personnages de taille normale changent de niveau de détail autour de 6, 15 et 30 m. Le retour au niveau précédent est décalé pour éviter un clignotement. Les poses distantes sont espacées. Les déplacements, les pas et la simulation continuent.
- Les huisseries et battants courants partagent leurs géométries, tout comme les arbres et les ampoules de rue. Les pièces rigides de chaque objet posé au sol sont regroupées.
- Les ombres de la lune et de la lampe changent de résolution et de fréquence. Trois sources fixes de la villa sont précalculées sur les surfaces. Les pavés utilisent une carte de lumière des réverbères.
- Auto ajuste la résolution sur huit paliers. Il descend après un ralentissement soutenu et attend trois fenêtres stables avant de remonter. Ultra reste un choix manuel.
