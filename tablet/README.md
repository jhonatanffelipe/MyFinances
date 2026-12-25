# MyFinances Tablet

App Android para tablet com **todas as telas e funções do desktop**, em retrato e paisagem.

As telas não são uma cópia: o app usa o código de `desktop/src` e as regras de `packages/core`.
O que muda no desktop aparece no tablet no próximo APK. Aqui ficam só as peças que no desktop
são do Electron:

| Peça | Desktop | Tablet |
|---|---|---|
| Ponte das telas (`window.electronAPI` / `appAPI`) | IPC + preload | `src/bridge.ts`, chamada direta |
| Banco local | sql.js + arquivo em `userData` | `src/engine/localDatabase.ts`: sql.js + pasta interna do app |
| Sessão cifrada | `safeStorage` | `src/engine/secureStore.ts`: Android Keystore |
| Rede | `net.isOnline()` | `src/engine/network.ts` |
| Escolher arquivo (CSV, banco da v1) | diálogo do sistema | `src/engine/files.ts` |
| Primeiro acesso por QR | não tem (ele gera o QR) | `src/ConnectByQr.tsx` |

O que muda de texto ou de tela entre os dois fica em `desktop/src/platform.ts`.

## Comandos

> Use **somente o Yarn** (v1). Precisa do Node 22 ou mais novo. Não é preciso instalar as
> dependências do `desktop/`.

| Comando | O que faz |
|---|---|
| `yarn dev` | Abre as telas no navegador (dados no navegador, bom para ajustar layout) |
| `yarn typecheck` | Checagem de tipos |
| `yarn build` | Compila as telas em `dist/` |
| `yarn sync` | Compila e copia para o projeto Android |
| `yarn apk` | Gera o APK em `../versions/v<versão>/` |
| `yarn studio` | Abre o projeto no Android Studio |

## Gerar o APK

**Pelo GitHub (sem instalar nada):** em **Actions → APK do tablet → Run workflow** sai um APK de
teste. Ao publicar a tag `vX.Y.Z`, o mesmo workflow cria o Release e anexa o APK.

**Na sua máquina:** com o Android Studio (SDK 36) e o JDK 21, rode `yarn install && yarn apk`.
O `ANDROID_HOME` precisa apontar para o SDK (ou crie `android/local.properties` com `sdk.dir=`).

### Chave de assinatura

O Android só atualiza um app por cima do outro se os dois forem assinados com a mesma chave.
Na primeira vez, rode na raiz:

```bash
yarn tablet:keystore
```

Ele cria a chave em `~/.myfinances/` (fora do repositório) e a guarda nos secrets do GitHub.
**Faça backup da pasta.** Sem a chave, o build local usa a chave de debug da máquina, e a tag
não publica o Release (só **Run workflow** com a opção *publicar* marcada, que usa uma chave
temporária: a versão seguinte vai exigir desinstalar o app antes).

## Versão

Mude só o `version` do `package.json`: o Gradle tira dele o `versionName` e o `versionCode`
(`2.1.0` → `20100`).
