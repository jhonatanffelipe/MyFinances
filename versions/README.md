# Versões do MyFinances

Cada pasta guarda os arquivos de uma versão. Os instaladores (`.exe`, `.dmg`, `.apk`) ficam
anexados ao [GitHub Release](https://github.com/jhonatanffelipe/MyFinances/releases)
correspondente; aqui ficam o banco (`setup.sql`, `migrations/`), a Edge Function, o guia e o
CHANGELOG daquela versão.

| Versão | Data | Plataformas | Migração de banco | Notas |
|---|---|---|---|---|
| [v2.1.1](v2.1.1/README.md) | 2026-12-25 | Tablet Android (os outros apps seguem na 2.0.0) | Não precisa (schema 1) | Barras do sistema na cor do menu |
| [v2.1.0](v2.1.0/README.md) | 2026-12-25 | Tablet Android (os outros apps seguem na 2.0.0) | Não precisa (schema 1) | App para tablet com tudo do desktop |
| [v2.0.0](v2.0.0/README.md) | 2026-11-07 | Windows, macOS, Android | Instalação nova (`setup.sql`, schema 1) | Família, Supabase próprio e offline-first |
| v1.0.0 | — | Windows, Android | — | SQLite compartilhado pelo OneDrive (tag `v1.0.0`) |

## Montar uma versão nova

O número da raiz (`package.json`) é o da release. Só os apps que mudaram sobem para ele; os
outros ficam na versão em que estavam e o README da versão aponta para o instalador antigo.

```bash
# 0. Só na primeira vez: cria a chave que assina o APK do tablet e a guarda nos secrets do GitHub
yarn tablet:keystore

# 1. Suba a versão em package.json (raiz) e nos apps que mudaram: desktop/package.json,
#    mobile/package.json + mobile/app.json (version e android.versionCode), tablet/package.json
cd desktop && yarn build:win && yarn build:mac && cd ..
cd mobile && yarn eas:apk && cd ..   # baixe o .apk para versions/vX.Y.Z/MyFinances-X.Y.Z.apk
yarn release:assets                   # monta versions/vX.Y.Z/ e avisa o que falta

# 2. Escreva versions/vX.Y.Z/README.md e o CHANGELOG, faça o commit e o merge na master

# 3. Publique a tag: o GitHub Actions compila o APK do tablet, cria o Release e anexa o arquivo
git tag vX.Y.Z && git push origin vX.Y.Z

# 4. Se houver instaladores novos dos outros apps, anexe ao mesmo Release
gh release upload vX.Y.Z versions/vX.Y.Z/*.{exe,dmg} versions/vX.Y.Z/MyFinances-X.Y.Z.apk
```
