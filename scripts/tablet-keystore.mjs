// Cria a chave que assina o APK do tablet e guarda uma cópia nos secrets do GitHub Actions.
// Rode UMA vez (`yarn tablet:keystore`). Precisa do JDK (keytool) e do GitHub CLI logado (gh).
//
// O Android só atualiza um app por cima do outro se os dois tiverem a MESMA chave. Por isso o
// arquivo fica fora do repositório, na sua pasta de usuário: faça um backup dele e da senha.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALIAS = 'myfinances-tablet';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(homedir(), '.myfinances');
const keystore = join(dir, 'tablet.jks');
const passwordFile = join(dir, 'tablet-senha.txt');

function run(cmd, args, options = {}) {
  try {
    execFileSync(cmd, args, { stdio: ['pipe', 'inherit', 'inherit'], cwd: root, ...options });
  } catch (err) {
    const missing = { keytool: 'Instale o JDK 21 (keytool).', gh: 'Instale o GitHub CLI e rode "gh auth login".' }[cmd];
    console.error(err.code === 'ENOENT' ? missing : `Falhou: ${cmd} ${args[0]}`);
    process.exit(1);
  }
}

mkdirSync(dir, { recursive: true });
if (existsSync(keystore)) {
  console.log(`Usando a chave que já existe: ${keystore}`);
} else {
  const password = randomBytes(24).toString('hex');
  writeFileSync(passwordFile, password, { mode: 0o600 });
  run(
    'keytool',
    ['-genkeypair', '-keystore', keystore, '-storetype', 'PKCS12', '-storepass:env', 'KS_PASS', '-alias', ALIAS,
      '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000', '-dname', 'CN=MyFinances Tablet'],
    { env: { ...process.env, KS_PASS: password } },
  );
}
const password = readFileSync(passwordFile, 'utf8').trim();

// Build local (yarn apk) com a mesma chave
writeFileSync(
  join(root, 'tablet', 'android', 'keystore.properties'),
  `storeFile=${keystore.replaceAll('\\', '/')}\nstorePassword=${password}\nkeyAlias=${ALIAS}\n`,
  { mode: 0o600 },
);

run('gh', ['secret', 'set', 'TABLET_KEYSTORE_BASE64'], { input: readFileSync(keystore).toString('base64') });
run('gh', ['secret', 'set', 'TABLET_KEYSTORE_PASSWORD'], { input: password });

console.log(`\nPronto. Faça backup destes dois arquivos (sem eles não dá para atualizar o app instalado):\n  ${keystore}\n  ${passwordFile}`);
