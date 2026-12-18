#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${SDK:-/workspace/sdk}
bt=${BUILD_TOOLS:-$sdk/android-15}
jar=${ANDROID_JAR:-$sdk/android-35/android.jar}
key=${KEYSTORE:-$sdk/veille.keystore}
mkdir -p build/{assets,classes,dex}
cp index.html build/assets/
cp node_modules/three/LICENSE build/assets/THREE-LICENSE.txt
node_modules/.bin/esbuild game.js --bundle --target=chrome80 --minify --outfile=build/assets/game.js
java -jar "$sdk/ecj.jar" -proc:none -1.8 -classpath "$jar" -d build/classes Game.java
"$bt/d8" --min-api 26 --lib "$jar" --output build/dex build/classes/fr/elotoha/veille/*.class
"$bt/aapt" package -f -M AndroidManifest.xml -I "$jar" -S res -A build/assets -F build/raw.apk
(cd build/dex && zip -q ../raw.apk classes.dex)
"$bt/zipalign" -f 4 build/raw.apk build/aligned.apk
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -alias veille -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Veille Local" -storepass android -keypass android
fi
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --out build/Veille.apk build/aligned.apk
"$bt/apksigner" verify --verbose build/Veille.apk
