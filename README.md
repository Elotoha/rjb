# Veille

Jeu d’infiltration 3D jouable hors ligne en français pour Android 8 ou plus récent. Utiliser une version à jour d’Android System WebView avec WebGL accéléré.

[Télécharger Veille 2.2 pour Android](https://github.com/Elotoha/rjb/raw/main/downloads/Veille-2.2.apk)

## Mises à jour

Installer la version 2.2 manuellement depuis la version 1.2 ou antérieure pour activer la vérification. À chaque ouverture, Veille consulte le numéro publié sur GitHub. Si une version plus récente est détectée, **Mettre à jour** ouvre le téléchargement dans le navigateur. Ouvrir ensuite l’APK téléchargé et confirmer la mise à jour dans Android. **Plus tard** ferme le jeu et la demande revient au prochain lancement.

Sans réseau, le jeu démarre après un délai maximal de 4,5 secondes si aucune mise à jour obligatoire n’a déjà été détectée. Une version requise connue reste obligatoire même hors ligne.

## Jouer

Déplacez-vous avec le stick gauche et glissez sur la moitié droite pour viser. La caméra s’arrête dès que le doigt s’immobilise. Seul un appui direct sur le rond rouge tire au tactile. La mitrailleuse tire quatre balles par rafale si le chargeur le permet. La recharge est automatique tant qu’il reste des munitions.

Chaque agent commence avec un pistolet. Approchez-vous d’une arme et touchez son nom pour la prendre. Avec deux armes, celle en main est échangée. Touchez l’arme équipée en bas de l’écran pour changer d’arme ou **Poser** pour la laisser sur place. La mitrailleuse lourde ralentit fortement la marche. Le lance-grenades peut tuer le tireur et ses alliés à courte distance.

Dans les trois missions, l’homme en costume patrouille dans la salle du fond du sous-sol B. Aucun marqueur ne révèle sa position. Après son élimination, le jaune indique l’annexe au nord. Contournez la villa à pied ou descendez l’escalier au fond de la maison en avançant entre les montants. Vous pouvez faire demi-tour à tout moment. Les accès sont indiqués en bleu. Dans le sous-sol A, suivez le balisage turquoise jusqu’à l’un des deux transferts vers B. Dans B, les couloirs orange mènent à l’ascenseur central qui remonte dans l’annexe. Les caisses rouges rendent de la vie, les caisses dorées donnent des munitions.

Les gardes enquêtent sur les tirs et les pas proches. Accroupissez-vous pour rester discret. Les monstres restent sous terre. Les chauves-souris et les chiens peuvent profiter d’une porte ouverte. Les loups-garous et le serpent peuvent déclencher les portes, le serpent peut aussi changer de secteur par ascenseur. Les ennemis sont en nombre fini. Les corps des ennemis, les armes posées et les impacts restent pendant la partie.

## Jouer ensemble

1. Sur le premier téléphone, choisissez **Réseau**, saisissez un nom de salle et choisissez Coop ou Combat. Le secteur de l’hôte est utilisé. Le pseudo et la couleur sont facultatifs.
2. Sur les autres téléphones, entrez le même nom. Le premier arrivé est marqué d’une étoile et choisit quand **Lancer**. Jusqu’à six personnes peuvent participer, même après le départ.
3. En **Coop**, éliminez la cible et retrouvez-vous tous vivants dans l’annexe. Le tir allié est actif. Les morts reviennent au départ après 2,5 secondes. En **Combat**, le premier à éliminer dix autres joueurs gagne. Les éliminations de gardes et les suicides ne comptent pas.

Les joueurs ressemblent aux gardes, avec une petite touche de couleur sur la tenue. Aucun nom ne flotte au-dessus des personnages. Le menu pause affiche les participants, mais la simulation continue en réseau. Si l’hôte quitte le salon, le joueur suivant prend la main.

Le nom de salle est la seule clé d’accès. Choisissez un nom difficile à deviner et évitez les données personnelles. Le Worker reçoit le nom de salle, le pseudo, la couleur et les commandes. Une salle existe en mémoire pendant la session. Une fois la dernière connexion fermée ou le serveur redémarré, elle est réinitialisée. Le solo reste disponible hors connexion.

## Serveur

Le Worker Cloudflare `veille-salles` utilise un Durable Object par salle. Le serveur exécute la simulation partagée dans `sim.js` et transmet les états par WebSocket sécurisé. Les coordonnées de collision des villas et leurs patrouilles se trouvent dans `layout.json`. Garder ces données en accord avec le décor de `game.js`.

Après `npm ci`, lancer `node sim.test.cjs` pour vérifier la simulation, puis `npx wrangler dev` pour un essai du serveur local. La configuration de déploiement est dans `wrangler.jsonc`. Depuis un compte Cloudflare autorisé, utiliser `npx wrangler deploy`. En cas de changement de domaine, adapter l’adresse WSS dans `game.js` et la politique de connexion dans `index.html`.

## Son et graphismes

Le menu **Son**, accessible depuis l’accueil et la pause, permet de régler séparément la musique, l’ambiance, les effets et les voix. Les réglages sont conservés sur l’appareil.

**The Glass Corridor** et **La règle du silence** alternent uniquement en mission, à la fin de chaque morceau et au début d’une nouvelle tentative. La pause suspend la lecture. Les alertes radio en français atténuent la musique. Au casque, le déplacement des gardes est audible en stéréo. Les murs étouffent les sons. Les bruitages varient entre herbe, dalles, parquet et tapis.

La Villa des Pins est sous la pluie, le Domaine du Lac est plus lumineux et la Résidence des Brumes est enveloppée de brouillard. La résolution, le nombre de particules et la fréquence de calcul des ombres s’adaptent à la cadence de rendu. Les gardes ralentissent, marquent des pauses et prennent le temps de faire demi-tour.

Les deux MP3 et les 58 sons de la banque sont embarqués. Les crédits et les informations sur les voix de synthèse figurent dans [les crédits sonores](sound/CREDITS.txt).

## Construire la version 2.2

Installer Java 21, Node.js avec npm, zip, les outils Android Build Tools 35.0.0 et la plateforme Android 35. Placer le compilateur Eclipse ECJ 3.38.0 sous `$SDK/ecj.jar`. Exécuter depuis la racine du dépôt en adaptant les chemins.

```sh
export SDK=/workspace/sdk
export BUILD_TOOLS="$SDK/android-15"
export ANDROID_JAR="$SDK/android-35/android.jar"
npm ci
./build.sh
```

Le script produit `build/Veille.apk` signé avec une clé de développement locale générée au premier lancement. Conserver cette clé hors du dépôt pour installer les mises à jour par-dessus la version précédente. La génération n’est pas destinée à une publication Play Store.

Pour chaque livraison, augmenter les attributs Android `versionCode` et `versionName`, puis exécuter `./build.sh --release` avec Python 3 disponible. La commande compare la signature à celle de la version 1.2 et prépare le nouvel APK et `downloads/latest.txt`. Publier ces deux fichiers ensemble avec le code sur la branche `main`. Vérifier ensuite que le lien de téléchargement de la nouvelle version retourne bien le fichier signé.

La page de jeu compilée se trouve dans `build/assets`. Dans un navigateur, ZQSD ou WASD déplacent le personnage, les flèches orientent la caméra, E déclenche le tir, F interagit, R change d’arme, G pose l’arme, C bascule la posture et Échap met en pause.

Le moteur Three.js est distribué sous licence MIT. Sa licence est incluse dans les ressources de l’APK.
