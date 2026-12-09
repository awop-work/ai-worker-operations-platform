# AWOP-10-02-C0 遠隔配布前検査の受け入れ

- Worker: Coordinator
- Attempt: rev7、Worker実行 `b29a32d6-d900-4ba7-953a-cd8db0f930df` の受け入れ
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T11:18:29Z

## 実行結果

Control Planeの配布前検査では、送信元のRustが検証して書き込んだマニフェストのSHA-256と識別子を、既存のSSHでStaging・本番へ渡す。受信側は対象環境、配布元、ファイルと識別子を照合し、DB・設定の読取や配布記録の保存より前に不一致を拒否する。Webの配布前検査も通った。[Worker実行記録](20261205T111644Z-slot-1-attempt-07.md)

## 変更Path

- `tools/awop-ops/src/preflight.rs`
- `deployment/{staging,production}/{preflight,remote-preflight}.sh`
- `scripts/deployment/clean-deploy.test.ts`

## 検証

- `npm run check:deployment` 成功。Workerの `npm run test:deployment` は119件成功、失敗・スキップ0件。Rustのマイグレーション名順序の対象試験1件も成功。
- Coordinatorは両環境でRustの返したハッシュと書き込まれたバイト列を独立に照合した。Commit・Run・Attempt、マイグレーションのハッシュ、ファイルの権限 `0600` が一致し、ブランチを取り違えた入力ではファイルが作成されなかった。
- 両環境の遠隔スクリプトを模擬ホストで実行し、改変、照合情報の欠落、シンボリックリンクの各条件でホスト操作前に拒否した。Workerの通し試験はマニフェスト差し替え、Web、前進マイグレーションと失敗時の停止も確認した。
- 変更した4本のBash構文と `git diff --check` を確認した。

## Findings

- VPS側でのControl Planeマニフェストの重複したNode検査を外した。Webのマニフェスト検証、転送するNodeのチェックサム、DB接続・マイグレーション比較、配布前検査の記録にはNodeが残る。
- 実VPS、GitHub Actions、稼働中DBへの配布は今回の受け入れに含めていない。

## Follow-up

- 配布先での確認と、Control Plane配布前検査の残存処理はG2で追う。
