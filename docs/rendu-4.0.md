# Rendu de Veille 4.0

Sur les huit vues de référence, le moteur soumet au total **3,0 % de triangles de plus** et effectue **1,7 % d’appels de rendu de plus** qu’en 3.9. Le coût des textures et la vitesse d’affichage sur un téléphone ne se déduisent pas de ces compteurs.

| Vue | Appels 3.9 | Appels 4.0 | Triangles 3.9 | Triangles 4.0 |
| --- | ---: | ---: | ---: | ---: |
| Départ | 227,5 | 229,5 | 99 897 | 104 467 |
| Place | 154,5 | 156,5 | 64 342 | 66 228 |
| Rue basse | 162,5 | 165,5 | 98 990 | 104 608 |
| Monastère | 109 | 109 | 39 522 | 37 756 |
| Maintenance | 81 | 85 | 27 728 | 27 754 |
| Vivarium | 61 | 62 | 27 372 | 29 106 |
| Complexe oublié | 84 | 88 | 20 755 | 21 828 |
| Hospice | 53,5 | 53,5 | 31 362 | 30 665 |
| Total des moyennes | 933 | 949 | 409 968 | 422 412 |

La [mesure de référence](rendu-3.9.md) correspond au commit `a153c53`. Pour reproduire la comparaison, lancer `npm ci`, puis `python docs/benchmark.py` dans chaque version avec Chromium et Playwright pour Python. Le script fixe la caméra et les personnages sur la première carte, en 844 × 390 et profil Élevé. Il conserve le même ordre de vues, laisse deux images de stabilisation et calcule une moyenne sur les quatre suivantes. Les appels comprennent les ombres et le rendu de l’arme.

## Détails de proximité

Les pièces de chaque personnage sont regroupées par articulation. Les attaches et filtres les plus fins sont limités au premier niveau de détail. Les plaques et le paquetage conservent leur silhouette au niveau suivant. Les petites pièces cylindriques utilisent moins de facettes. Les lames et écailles gardent leur profil effilé.

Chaque groupe de décor de proximité est mesuré depuis sa partie la plus proche du joueur. Selon sa taille, le groupe est masqué entre 14 et 26 mètres. Deux mètres séparent les seuils de retrait et de réapparition. Les textures de pierre restent en place à toute distance. Les portes métalliques partagent une texture et une géométrie à deux faces, fixées au rideau mobile.

## Contrôles de régression

- Lancer `node render.test.cjs` et `node sim.test.cjs` pour contrôler les géométries, les distances de transition, les passages entre secteurs et la simulation.
- En mission, viser avec un doigt et tirer avec l’autre. Vérifier que le cercle rougit au contact, puis reprend l’aspect du pad au relâchement. Faire glisser un doigt du pad vers le cercle sans le soulever et vérifier que le compteur de munitions ne change pas.
- Reprendre une sauvegarde 3.9, changer de profil graphique et traverser la place. Reculer puis avancer devant une vitrine pour contrôler la transition. Vérifier des deux côtés d’une porte du bunker que sa peinture monte avec le battant.
