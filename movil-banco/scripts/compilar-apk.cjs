// Compila el APK de depuración con el Gradle que trae el proyecto (gradlew) y lo deja en apps/banco-demo.apk.
// Sirve en Windows y en macOS. Requiere JDK 21 y el SDK de Android (ANDROID_HOME); ver README.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const android = path.join(__dirname, '..', 'android');
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
execFileSync(gradlew, ['assembleDebug', '-q'], { cwd: android, stdio: 'inherit', shell: process.platform === 'win32' });
const origen = path.join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const destino = path.join(__dirname, '..', 'apps', 'banco-demo.apk');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.copyFileSync(origen, destino);
console.log(`APK listo: apps/banco-demo.apk (${(fs.statSync(destino).size / 1048576).toFixed(1)} MB)`);
