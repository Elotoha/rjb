# Veille

Jeu d’infiltration 3D hors ligne en français pour Android 8 ou plus récent. Utiliser une version à jour d’Android System WebView avec WebGL accéléré.

## Jouer

En paysage, déplacez-vous avec le stick gauche et tournez la caméra avec le droit. La carte indique votre orientation en blanc. Récupérez le losange jaune en vous approchant, puis rejoignez la sortie verte. Les conteneurs coupent la ligne de vue des gardes. Accroupissez-vous pour réduire leur portée de détection. Si la jauge rouge se remplit, la mission recommence après un appui sur Réessayer.

Les quais, Le dépôt et Station Nord se débloquent dans l’ordre. Le dernier secteur atteint est sauvegardé localement.

## Construire la version 1.0

Installer Java 21, Node.js avec npm, zip, les outils Android Build Tools 35.0.0 et la plateforme Android 35. Placer le compilateur Eclipse ECJ 3.38.0 sous `$SDK/ecj.jar`. Exécuter depuis la racine du dépôt en adaptant les chemins.

```sh
export SDK=/workspace/sdk
export BUILD_TOOLS="$SDK/android-15"
export ANDROID_JAR="$SDK/android-35/android.jar"
npm ci
./build.sh
```

Le script produit `build/Veille.apk` signé avec une clé de développement locale générée au premier lancement. Conserver cette clé hors du dépôt pour installer les mises à jour par-dessus la version précédente. La génération n’est pas destinée à une publication Play Store.

La page de jeu compilée se trouve dans `build/assets`. Dans un navigateur, ZQSD ou WASD déplacent le personnage, les flèches gauche et droite tournent la caméra, C bascule la posture et Échap met en pause.

Le moteur Three.js est distribué sous licence MIT. Sa licence est incluse dans les ressources de l’APK.
