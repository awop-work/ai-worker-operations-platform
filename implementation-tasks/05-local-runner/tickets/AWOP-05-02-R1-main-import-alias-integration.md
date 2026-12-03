# AWOP-05-02-R1: 最新main Import Alias統合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/05-local-runner.md` 8.1
- 対応AC：20.1共通安全確認、PR前CI Gate
- 親チケット：AWOP-05-02
- 依存：AWOP-05-02-C0、AWOP-05-02-C1、AWOP-05-02-C2、AWOP-10-16

## 目的

最新`main`のcross-directory import alias規約へ05-02の受入済み実装を適合させ、挙動を変えずにPR前Lint／Compiled Test Gateを通す。

## Write Scope

- `src/control-server/pairing-exchange.ts`
- `src/control-server/persistence/pairing-code-store.ts`
- `src/control-server/persistence/runner-registration.ts`
- `src/local-runner/cli.ts`
- `tests/integration/awop-05-02-pairing-store.test.ts`
- `tests/integration/awop-05-02-registration.test.ts`
- `tests/unit/awop-05-02-cli.test.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/unit/awop-05-02-runner-registration.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-02`

## 対象

- [x] cross-directoryの相対Importを既存`@/` repository aliasへ置換する
- [x] 同一directory内の相対Importと公開Contract、実行挙動は変更しない
- [x] C0〜C2のUnit／Integration Test discoveryを維持する

## 対象外

- 新規機能、Schema／Migration、依存Package、API／Error契約、Ticket工数Test

## 受け入れ条件

- [x] 対象9ファイルの`no-restricted-imports` Errorが0件になる
- [x] C0〜C2の既存Test結果と専用DB受入Evidenceを無効化する挙動変更がない
- [x] 最新main統合後の`npm run check`と`git diff --check`が成功する

## 検証

- [x] 対象Lint
- [x] Typecheck、Repository Build、Compiled Test
- [x] `npm run check`、`git diff --check`

## Coordinator受入Evidence

- 対象9ファイルの実差分がcross-directory Import specifierの`@/`置換だけであることを確認した。
- Clean BuildでLint、Typecheck、Repository Build、Compiled Test 198件（165 pass、33 skip、0 fail）を確認した。
- AWOP-13-09-R1適用後の`npm run check`と`git diff --check`が成功し、C0〜C2の既存専用DB受入Evidenceを無効化する挙動変更がないことを確認した。

## 実装メモ

AWOP-10-16で導入済みの`@/` aliasとrewrite toolを再利用し、Import specifier以外を変更しない。
