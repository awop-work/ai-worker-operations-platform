# AWOP-10-15: Repository全体のJavaScript排除／TypeScript移行

- 状態：DONE
- 優先度：P1
- 見積もり：8人日
- 種別：開発衛生のFollow-up。5人日を超えるため子チケットへ分割する
- 対応範囲：Repository管理下のScript、Test、Lint設定、実行手順
- 対応AC：製品ACなし。開発時の型検査、再現可能なTest実行、協調Runtimeの安全境界を対象とする
- 依存：AWOP-10-14

## 目的

Repositoryに残る`.mjs`の実行ファイル、Test、Lint設定をTypeScriptへ移行し、生成物を除く管理対象のJavaScript実行経路をなくす。

## 対象

- `scripts/`、`implementation-tasks/13-decisions/`、`tests/`、`eslint.config.*`に残るJavaScript実行ファイル
- strict TypeScriptの型検査、Build、Node Test実行経路とPackage Script
- 移行後もAgent Runtime隔離、PostgreSQL安全境界、Decision検査、Runner Spikeのfail-closed判定を維持すること
- 既存の子TicketをDecision検査が重複Ticketと誤判定しないこと

## 対象外

- `src/`の製品機能、Database Schema、Migration、Runner安全Policyの意味変更
- `node_modules/`、`.next/`、`dist/`など生成物のTypeScript化またはRepositoryへの追加
- 型付けのためだけの新しいRuntime依存Package追加。既存Toolchainで成立しない場合はBlockerとして記録する

## 受け入れ条件

- [x] 子Ticket P1〜P3で管理対象の`.mjs`を`.ts`または`.tsx`へ移行し、旧実装との二重化を残さない
- [x] 子Ticket P4でPackage Script、Build出力、Test実行、Lint設定を新しいTypeScript経路へ切り替える
- [x] `npm run check`相当の主要検証、全Unit／Integration Test、Decision検査、Agent隔離Testが再現可能に成功する
- [x] 移行前後で安全停止、Credential／外部通信境界、実DB Opt-in、Dedicated DB未設定時のSkipを維持する
- [x] 管理対象ファイルを検索して`.mjs`が残っていないことを確認し、残す場合は外部Toolchain制約と解除条件をTicketへ記録する
- [x] 生成物、Secret、実外部Serviceへの接続を変更またはRepositoryへ追加しない

## 検証

- [x] 各子Ticketのstrict TypeScript型検査またはBuild
- [x] 全Unit／Integration Test、Agent Runtime隔離Test、Decision検査
- [x] `npm run lint`、`npm run check:file-size`、`git diff --check`
- [x] 管理対象の`.mjs`／`.js`棚卸しと生成物除外の確認

## 子チケット

| 子 | 内容 | 人日 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-10-15-P1](./AWOP-10-15-P1-agent-runtime-typescript.md) | Agent協調Runtimeと関連Test | 2 | AWOP-10-14 | DONE |
| [AWOP-10-15-P2](./AWOP-10-15-P2-repository-maintenance-typescript.md) | DB／Decision／file-size Toolingと関連Test | 2 | AWOP-10-14 | DONE |
| [AWOP-10-15-P3](./AWOP-10-15-P3-remaining-tests-and-spikes-typescript.md) | 残りのSpike、Test、ESLint設定 | 3 | AWOP-10-14 | DONE |
| [AWOP-10-15-P4](./AWOP-10-15-P4-repository-execution-integration.md) | Package Scriptと全体実行経路の統合 | 1 | P1〜P3 | DONE |

## Coordinator Review

P1〜P3は実差分、strict TypeScript検査、対象Test、検査経路、Scopeを確認して受入済みである。P1〜P3の受入を前提にP4をDispatchし、Package Script、`tsconfig.spikes.json`、文書の旧Path、全体検証を統合する。既存のAWOP-05-01-P4はMemory制限が現macOSで`UNAVAILABLE`のため、TypeScript移行の進捗とは別に正式な安全判定を保留する。

P4 attempt 3の実差分、Summary、Build／Test／Typecheck／Lint／Decision検査を確認し、現Indexを変更しない隔離Clean Index検証で`APP_BASE_URL`付き`npm run check`がexit 0となることを確認した。P1〜P4の受入条件、実DB未設定時の安全なSkip、Agent Runtime隔離、旧`.mjs`／意図しない`.js`の棚卸しを満たしたため、親チケットを`DONE`へ更新する。現作業ツリーの未Stage差分は受入判定のために改変していない。
