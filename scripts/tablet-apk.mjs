// Compila o APK do tablet nesta máquina e copia para versions/v<versão>/ (yarn apk em tablet/).
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const android = join(root, 'tablet', 'android');
const { version } = JSON.parse(readFileSync(join(root, 'tablet', 'package.json'), 'utf8'));
const windows = process.platform === 'win32';

if (!windows) chmodSync(join(android, 'gradlew'), 0o755);
execFileSync(windows ? 'gradlew.bat' : './gradlew', ['assembleRelease'], { cwd: android, stdio: 'inherit', shell: windows });

const out = join(root, 'versions', `v${version}`);
mkdirSync(out, { recursive: true });
const apk = join(out, `MyFinances-Tablet-${version}.apk`);
cpSync(join(android, 'app/build/outputs/apk/release/app-release.apk'), apk);
console.log(`\nAPK pronto: ${apk}`);
