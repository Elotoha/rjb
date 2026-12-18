#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${SDK:-/workspace/sdk}
bt=${BUILD_TOOLS:-$sdk/android-15}
jar=${ANDROID_JAR:-$sdk/android-35/android.jar}
key=${KEYSTORE:-$sdk/veille.keystore}
mkdir -p build/{assets,classes,dex}
cp index.html build/assets/
cp sound/CREDITS.txt build/assets/
cp sound/the_glass_corridor.mp3 sound/la_regle_du_silence.mp3 build/assets/
cp node_modules/three/LICENSE build/assets/THREE-LICENSE.txt
node_modules/.bin/esbuild game.js --bundle --loader:.ogg=binary --target=chrome80 --minify --outfile=build/assets/game.js
java -jar "$sdk/ecj.jar" -proc:none -1.8 -classpath "$jar" -d build/classes Game.java UpdateInfo.java
"$bt/d8" --min-api 26 --lib "$jar" --output build/dex build/classes/fr/elotoha/veille/*.class
"$bt/aapt" package -f -M AndroidManifest.xml -I "$jar" -S res -A build/assets -F build/raw.apk
(cd build/dex && zip -q ../raw.apk classes.dex)
"$bt/zipalign" -f 4 build/raw.apk build/aligned.apk
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -alias veille -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Veille Local" -storepass android -keypass android
fi
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --out build/Veille.apk build/aligned.apk
"$bt/apksigner" verify --verbose build/Veille.apk

# Préparer ensemble l’APK signé et son indicateur de version pour GitHub.
if [[ ${1:-} == --release ]]; then
  cert() {
    "$bt/apksigner" verify --print-certs "$1" | awk '/Signer #1 certificate SHA-256 digest:/ {print $NF}'
  }
  signature=$(cert build/Veille.apk)
  if [[ -z "$signature" || "$signature" != "$(cert downloads/Veille-1.2.apk)" ]]; then
    echo "La clé de signature ne correspond pas à la version installée." >&2
    exit 1
  fi
  "$bt/aapt" dump badging build/Veille.apk > build/package.txt
  python3 - <<'PY'
from pathlib import Path
import re, shutil

info = Path('build/package.txt').read_text()
match = re.match(r"package: name='fr\.elotoha\.veille' versionCode='([1-9][0-9]{0,8})' versionName='([0-9]{1,4}(?:\.[0-9]{1,4}){1,2})'", info)
if not match:
    raise SystemExit("Version Android non reconnue")
code, name = match.groups()
feed = Path('downloads/latest.txt')
apk = feed.parent / f'Veille-{name}.apk'
previous = feed.read_text().splitlines() if feed.exists() else ['3', '1.2']
if int(code) <= int(previous[0]) or apk.exists():
    raise SystemExit("Augmenter versionCode et versionName avant une nouvelle publication")
shutil.copyfile('build/Veille.apk', apk)
feed.write_text(f'{code}\n{name}\n')
print(f"Publier ensemble {apk} et {feed}")
PY
fi
