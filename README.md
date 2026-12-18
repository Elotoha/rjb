# Veille

Jeu d’infiltration 3D hors ligne en français pour Android 8 ou plus récent. Utiliser une version à jour d’Android System WebView avec WebGL accéléré.

[Télécharger Veille 1.2 pour Android](https://github.com/Elotoha/rjb/raw/main/downloads/Veille-1.2.apk)

## Jouer

Vous êtes un agent secret en vue subjective. Explorez la Villa des Pins, le Domaine du Lac et la Résidence des Brumes. Chaque jardin mène à six pièces de plain-pied. La cible apparaît dans une pièce aléatoire et change de pièce au cours de la mission.

En paysage, déplacez-vous avec le stick gauche et tournez la caméra avec le droit. La flèche blanche indique votre orientation. Le losange jaune repère la cible. Alignez le viseur sur la cible et appuyez sur **Tirer**, puis rejoignez la sortie verte. Chaque appui tire une balle. Le pistolet se recharge automatiquement après huit tirs.

Les haies et les murs coupent la ligne de vue des gardes. Accroupissez-vous pour réduire leur portée de détection. Les gardes au sol et dans les deux tours ouvrent le feu dès la détection. Les tirs peuvent manquer. Le cinquième impact termine la mission. Les personnages touchés chutent et restent au sol.

Utilisez **Tenue** dans le menu ou en pause pour choisir les couleurs des gants, des manches et du pistolet. Le dernier secteur débloqué est sauvegardé localement.

## Construire la version 1.2

Installer Java 21, Node.js avec npm, zip, les outils Android Build Tools 35.0.0 et la plateforme Android 35. Placer le compilateur Eclipse ECJ 3.38.0 sous `$SDK/ecj.jar`. Exécuter depuis la racine du dépôt en adaptant les chemins.

```sh
export SDK=/workspace/sdk
export BUILD_TOOLS="$SDK/android-15"
export ANDROID_JAR="$SDK/android-35/android.jar"
npm ci
./build.sh
```

Le script produit `build/Veille.apk` signé avec une clé de développement locale générée au premier lancement. Conserver cette clé hors du dépôt pour installer les mises à jour par-dessus la version précédente. La génération n’est pas destinée à une publication Play Store.

La page de jeu compilée se trouve dans `build/assets`. Dans un navigateur, ZQSD ou WASD déplacent le personnage, les flèches orientent la caméra, E déclenche le tir, C bascule la posture et Échap met en pause.

Le moteur Three.js est distribué sous licence MIT. Sa licence est incluse dans les ressources de l’APK.
