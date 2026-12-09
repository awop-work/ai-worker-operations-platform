# AWOP-10-02-C0 配布前のソース検査

- Worker: coordinator
- Attempt: 改訂4の受け入れ
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T08:00:05Z

## 実行結果

Stagingと本番で、Control Planeの配布前に使うソース検査情報を同じRustコマンドで生成する。両環境の既存スクリプトから呼び出す。 [Worker報告](20261205T075520Z-slot-1-attempt-04.md)

## 変更Path

- `tools/awop-ops/src/preflight.rs`、`tools/awop-ops/src/main.rs`
- `deployment/staging/preflight.sh`、`deployment/production/preflight.sh`
- `scripts/deployment/clean-deploy.test.ts`

## 検証

- 旧Node生成処理とRust `ad619b25` を、Control Plane `3dc0c73` の80件のマイグレーションと合成の入力で実行した。各環境5ケースが一致した。正常時は出力がバイト単位で一致し、ファイル権限は0600だった。入力不足とシンボリックリンクは出力前に拒否された。
- WorkerのRust試験1件、配布スクリプトの模擬ホスト試験4件、TypeScript型検査、Bash構文と差分の検査が成功した。

## Follow-up

- 配布全体のローカル回帰試験と、実VPSでの配布・起動時検証は別に残る。
