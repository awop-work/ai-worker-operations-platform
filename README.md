# AI Worker Operations Platform

共有型AI開発オーケストレーション基盤の実装Repositoryです。現在はAWOP-01-01の開発基盤だけを用意しています。

## 必要な環境

- Node.js 24.14.0
- npm 11.9.0

Node.jsの版は`.nvmrc`、npmの版は`package.json`に固定しています。

## Setupと検証

```sh
npm ci
cp .env.example .env.local
cp .env.runner.example .env.runner.local
npm run check
```

`npm run check`はLint、WebとLocal Runnerの型検査、Unit Test、Web Buildを順に実行します。Unit TestのためにLocal RunnerもBuildします。

## ローカル起動

Control Serverを起動します。

```sh
npm run dev
```

別TerminalでLocal Runnerの起動確認を行います。

```sh
npm run build:runner
npm run start:runner
```

Local Runnerは設定を検査してHealth情報を出力した後に終了します。Runnerの常駐処理、通信、Operation Journalは後続チケットで実装します。

## 配置

- `src/app`: Next.jsによるWeb入口
- `src/control-server`: Control ServerのServer側処理
- `src/local-runner`: macOS Local Runnerの独立したBuild対象
- `src/shared`: Control ServerとLocal Runnerが共有する型と副作用のない処理
- `tests/unit`: Node.js標準Test RunnerによるUnit Test
- `tests/fixtures`: 後続試験で使う合成Fixtureの配置先

Process境界の前提は[`docs/adr/0001-repository-and-process-boundaries.md`](docs/adr/0001-repository-and-process-boundaries.md)に記録しています。

## ローカル設定

Web用の`.env.local`とLocal Runner用の`.env.runner.local`を分け、Commitしません。RunnerへControl Server側の設定をまとめて渡さないためです。例にはSecretを含めないでください。設定Errorは項目名だけを示し、入力値は出力しません。
