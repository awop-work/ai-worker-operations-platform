# AWOP 旧テストの削除とCIの更新

- Worker coordinator
- Attempt ローカル作業ツリーへの追加反映
- Outcome completed
- Execution Repository control-plane
- Updated At 2026-11-19T07:57:21Z

## 実行結果

[前回の整理](20261119T074109Z-coordinator-delete-redundant-test-cases.md)でCIから直接参照されていたControl Planeの旧テスト35宣言を再確認し、9ファイルを削除した。全5リポジトリで[削除可と判定した1,053宣言](../../../../docs/audits/2026-11-18/test-case-immediate-deletion.md)の削除が完了した。台帳の残存数は5,221宣言、削除ファイルは累計56本。

## 変更Path

- `tests/integration/` からAWOP-04-02 D0・D2、AWOP-07-05 C0、AWOP-07-12 C0・C1・C2・ローカルGit fixture・R3、AWOP-09-02 C1の旧テストを削除した。
- `.github/workflows/ci.yml`、`.github/actions/run-workflow-database-gates/action.yml`、`.github/actions/run-product-database-gates/action.yml` と `tsconfig.control-plane-tests.json` から削除したファイルの参照を外した。

## 検証

- 現行CIのPR向けDBアクションをローカルの一時PostgreSQLで順に実行した。既存の重要DB検証102件、Result継続11件が成功し、失敗とスキップは0件だった。残すキュー・キャンセル・Command Outboxなどを対象にしたDB検証も18件成功した。
- Control Planeの `npm run typecheck:control-plane-tests` とCIのテスト選択に関する単体テスト9件が成功した。変更したYAMLのDBテスト指定72箇所が既存ソースを参照することを確認した。
- 全5リポジトリの作業ツリーで削除対象が台帳と一致し、照合対象の残存テストの名称、登録順、本体に差異がないことを確認した。`git diff --check` も成功した。

## Findings

- 旧Controller再起動処理とCommand Replayの検証は、現行のResult受信経路では呼ばれない実装を対象としていた。現行の受信、再送、古いResultの扱い、再起動後の継続を検証する `tests/integration/awop-04-13-result-continuation.test.ts` をPR向けCIに指定した。キュー検証とDB状態が干渉しないよう、別ステップでDBを初期化する。
- Remote Cancelは現行のR2・R4・R5・R6、キューは公平な取得順と競合時の再評価、Command OutboxはC0の検証がCIに残る。

## Follow-up

変更はローカル作業ツリーに反映済み。GitHub Actions上の実行は未確認。
