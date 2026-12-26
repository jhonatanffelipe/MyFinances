# MyFinances v2.1.1

Correção no app para **tablet Android**: as faixas do sistema (relógio em cima e navegação
embaixo) agora têm a cor escura do menu, com os ícones claros. Antes ficavam brancas.

> **Já tem a 2.1.0 instalada?** Ela foi assinada com uma chave provisória, então o Android não
> atualiza por cima. Confira se o app mostra "Sincronizado", desinstale e instale esta. Os dados
> voltam do Supabase quando você conectar de novo.

> **Banco de dados:** não precisa de migração (schema versão **1**). O tablet usa o mesmo
> projeto Supabase dos outros apps. Primeira instalação? Siga o
> [guia de instalação](https://github.com/jhonatanffelipe/MyFinances/blob/master/docs/guia-instalacao.md).

## Downloads

| Aparelho | Arquivo |
|---|---|
| **Tablet Android** (atualizado) | [MyFinances-Tablet-2.1.1.apk](https://github.com/jhonatanffelipe/MyFinances/releases/download/v2.1.1/MyFinances-Tablet-2.1.1.apk) |
| Celular Android (2.0.0, sem mudanças) | [MyFinances-2.0.0.apk](https://github.com/jhonatanffelipe/MyFinances/releases/download/v2.0.0/MyFinances-2.0.0.apk) |
| Windows 10/11 (2.0.0, sem mudanças) | [MyFinances-Setup-2.0.0.exe](https://github.com/jhonatanffelipe/MyFinances/releases/download/v2.0.0/MyFinances-Setup-2.0.0.exe) |
| macOS Apple Silicon (2.0.0, sem mudanças) | [MyFinances-2.0.0-arm64.dmg](https://github.com/jhonatanffelipe/MyFinances/releases/download/v2.0.0/MyFinances-2.0.0-arm64.dmg) |

## Instalar no tablet

1. Baixe o `MyFinances-Tablet-2.1.1.apk` no tablet (Android 7 ou mais novo) e abra o arquivo.
2. Permita instalar apps desta fonte quando o Android pedir.
3. No computador, abra **Membros → Conectar celular**. No tablet, toque em **Ler QR do
   computador**, aponte a câmera e escolha **Sou eu**. No computador, clique em **Permitir**.

Sem câmera ou sem computador por perto, use um código de convite ou informe a Project URL e a
Publishable key em **Criar meu banco**.

## O que o app de tablet tem

- **Tudo do desktop no tablet:** dashboard com todos os gráficos, movimentações com todos os
  filtros e faturas agrupadas, fixos, categorias com limite, cartões, importação de CSV,
  membros, convites, aparelhos e importação do banco da v1.
- **Duas orientações:** em paisagem o menu fica fixo na lateral; em retrato vira uma gaveta.
  Girar o tablet não perde o que você estava preenchendo.
- **Offline:** os dados ficam no tablet e sincronizam quando a internet volta.
- O app do celular continua igual e pode ser usado junto, na mesma conta.
