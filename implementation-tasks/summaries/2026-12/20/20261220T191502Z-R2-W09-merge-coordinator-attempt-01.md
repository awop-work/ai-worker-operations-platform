# R2-W09 マージとStaging配布の記録

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-20T19:15:02Z

## 実行結果

19件を受け入れ、次の7件をマージした。サーバーの配布成功を確認してからWebをマージした。

- [awop-protocol #35](https://github.com/awop-work/awop-protocol/pull/35) → `main` `ef78f92d3a12`
- [awop-workflow #12](https://github.com/awop-work/awop-workflow/pull/12) → `main` `ad5c80e1e3ad`
- [awop-ops #9](https://github.com/awop-work/awop-ops/pull/9) → `main` `8172830f2c23`
- [ai-worker-operations-platform #297](https://github.com/awop-work/ai-worker-operations-platform/pull/297) → `main` `ff9d767bb20c`
- [awop-runner #89](https://github.com/awop-work/awop-runner/pull/89) → `main` `e28c7b53cf09`
- [awop-control-plane #209](https://github.com/awop-work/awop-control-plane/pull/209) → `develop` `d32eb673d141`
- [awop-web #75](https://github.com/awop-work/awop-web/pull/75) → `develop` `eb59ff817898`

## 変更Path

- サーバーの `crates/awop-control-plane/src/browser_invites.rs` と `crates/awop-control-plane/tests/support/invite_delivery.rs` で確認コードを同時に求めた場合の競合処理と試験を修正。
- サーバー、Runner、Webの依存定義とロックを、先に取り込んだ共通ライブラリの版に更新した。各機能の変更は上記PRを参照。

## 検証

- PostgreSQL 16の専用DBで同じ招待の確認コードを並行して要求。通常試験では28回再現せず、監査記録の書き込みを遅らせて4回中4回で503を再現した。修正後は同条件6回すべてで成功1件と競合1件、模擬送信は1通だけ。単体5件と通常のHTTP試験も成功。[サーバーのCI](https://github.com/awop-work/awop-control-plane/actions/runs/50661300157)が成功した。
- 版の固定後にWebの型検査、Runnerの配布物検査6件、サーバーのHTTP契約12件と専用DBの7件・4件を確認した。
- GitHub Actionsで[サーバーの配布](https://github.com/awop-work/awop-ops/actions/runs/50662715532)と[Webの配布](https://github.com/awop-work/awop-ops/actions/runs/50666029121)の対象版照合、移行前検査、Stagingへの導入、ビルド環境の後片付けが順に成功した。
- `git status --short --untracked-files=all` は7件の担当作業ツリーでPR作成後・マージ前・マージ後・取り込み後に出力なし。各取り込み先をfast-forwardで同期した。資料の元の作業ツリーは既存の変更59件を内容ごと保全した。

## Findings

- 監査の連番が同時に割り当てられた場合だけ競合に変換する。他のDB異常を一律に競合扱いしない。
- 承認された検証用ビルド出力 `candidate-cp/target` と `runner-joined/target` だけを削除。既存のDB、通常のビルド先には触れていない。
- Stagingの配布結果はActionsで確認した。実アカウントでの招待、実機へのRunner配布、本番環境やDNSの変更は行っていない。

## Follow-up

- R2-W10で担当者通知、複数リポジトリの受領と完了、管理者の報告閲覧、混雑時の制御と再接続を結合して確認する。本番の管理画面の公開前に管理用ドメインとTLSを別途確認する。
