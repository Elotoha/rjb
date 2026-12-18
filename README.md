# Veille

Jeu d’infiltration 3D jouable hors ligne en français pour Android 8 ou plus récent. Utiliser une version à jour d’Android System WebView avec WebGL accéléré.

[Télécharger Veille 1.5 pour Android](https://github.com/Elotoha/rjb/raw/main/downloads/Veille-1.5.apk)

## Mises à jour

Installer la version 1.5 manuellement depuis la version 1.2 ou antérieure pour activer la vérification. À chaque ouverture, Veille consulte le numéro publié sur GitHub. Si une version plus récente est détectée, **Mettre à jour** ouvre le téléchargement dans le navigateur. Ouvrir ensuite l’APK téléchargé et confirmer la mise à jour dans Android. **Plus tard** ferme le jeu et la demande revient au prochain lancement.

Sans réseau, le jeu démarre après un délai maximal de 4,5 secondes si aucune mise à jour obligatoire n’a déjà été détectée. Une version requise connue reste obligatoire même hors ligne.

## Jouer

Vous êtes un agent secret en vue subjective. Explorez la Villa des Pins, le Domaine du Lac et la Résidence des Brumes. Chaque jardin mène à six pièces de plain-pied. La cible apparaît dans une pièce aléatoire et change de pièce au cours de la mission.

En paysage, déplacez-vous avec le stick gauche et glissez sur l’écran en dehors des commandes pour regarder autour de vous. Un glissement sur la moitié de la largeur tourne la vue de 60°. La sensibilité verticale est réduite de 28 %. La vue s’arrête dès que le doigt se lève. La flèche blanche indique votre orientation. Le losange jaune repère la cible. Alignez le viseur sur la cible et appuyez sur **Tirer**, puis rejoignez la sortie verte. Chaque appui tire une balle. Le pistolet se recharge automatiquement après huit tirs.

Les haies et les murs coupent la ligne de vue des gardes. Accroupissez-vous pour réduire leur portée de détection. Les gardes au sol et dans les deux tours ouvrent le feu dès la détection. Les tirs peuvent manquer. Le cinquième impact termine la mission. Les personnages touchés chutent et restent au sol.

Utilisez **Tenue** dans le menu ou en pause pour choisir les couleurs des gants, des manches et du pistolet. Le dernier secteur débloqué est sauvegardé localement.

## Son et graphismes de la version 1.5

Le menu **Son**, accessible depuis l’accueil et la pause, permet de régler séparément la musique, l’ambiance, les effets et les voix. Les réglages sont conservés sur l’appareil.

**The Glass Corridor** et **La règle du silence** alternent uniquement en mission, à la fin de chaque morceau et au début d’une nouvelle tentative. La pause suspend la lecture. Les alertes radio en français atténuent la musique. Au casque, le déplacement des gardes est audible en stéréo. Les murs étouffent les sons. Les bruitages varient entre herbe, dalles, parquet et tapis.

La Villa des Pins est sous la pluie, le Domaine du Lac est plus lumineux et la Résidence des Brumes est enveloppée de brouillard. La résolution, le nombre de particules et la fréquence de calcul des ombres s’adaptent à la cadence de rendu. Les gardes ralentissent, marquent des pauses et prennent le temps de faire demi-tour.

Les deux MP3 et les 58 sons de la banque sont embarqués. Les crédits et les informations sur les voix de synthèse figurent dans [les crédits sonores](sound/CREDITS.txt).

## Construire la version 1.5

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

La page de jeu compilée se trouve dans `build/assets`. Dans un navigateur, ZQSD ou WASD déplacent le personnage, les flèches orientent la caméra, E déclenche le tir, C bascule la posture et Échap met en pause.

Le moteur Three.js est distribué sous licence MIT. Sa licence est incluse dans les ressources de l’APK.
