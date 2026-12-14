# AWOP-17-01 実行Summary

- Worker: coordinator
- Attempt: 手動記録／再ログイン時の担当変更の復旧
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T17:26:01Z

## 実行結果

[Webの再レビュー指摘](https://github.com/awop-work/awop-web/pull/67#discussion_r4916648121)を修正前のControl Plane `42bdc106c` で再現した。担当解除の保存後に応答を失い、旧認証の期限が切れた後も、別の認証で同じ本人が照会すると409が返り保留が続いた。修正後は旧結果を開示せず、現在の担当者から手動操作を再開できた。

## 変更Path

- [Control Plane #201](https://github.com/awop-work/awop-control-plane/pull/201) `9137e8d10` の `browser_assignment_resolution.rs`、`browser_assignment_change.rs` と `runner_task_receipt.rs`。
- [Web #67](https://github.com/awop-work/awop-web/pull/67) `2f511edea` の `task-assignee-api.ts`、`task-assignee.tsx` と担当者欄の試験。
- [Protocol #29](https://github.com/awop-work/awop-protocol/pull/29) `d563498b0` の `schemas/browser/task.schema.json`、OpenAPI、規則、生成物と適合試験。
- `detailed-design/api/README.md`、`detailed-design/database/README.md` と[対象チケット](../../../../17-phase-2/tickets/AWOP-17-01.md)。

## 検証

- 専用PostgreSQL 16で `awop-db apply-local` と `check-local` を実行。既存の操作記録と認証セッションを使用し、移行の追加はない。最終差分の `receipt_outcome_over_http_and_postgres`、`session_http_matches_cookie_csrf_and_persisted_transition` が合格した。
- 旧認証が有効、該当行がない、または状態不明なら解除しない。アイドル期限、絶対期限、失効を確認できる場合は、照会を繰り返しても現在の担当者と元の操作ID・版・変更先だけを返した。本人、権限、世代、対象と入力の不一致、遅延変更を拒否し、保存状態の不変を確認した。
- `cargo run -p xtask --locked --offline -- contracts verify --scope all` と型検査、Protocolの `npm test` 392件、Webの担当者API・描画・関連試験47件と型検査、変更箇所のLintが合格した。
- 一時コピーのHTTP試験で取得した合成応答をWebの通信処理に渡し、生成した検証関数と描画結果を `node --test` で確認した。変更・解除と再読込の8件、同じタブの再ログインに関する8件が合格した。正しい通知では元の要求を再送せず、次の手動変更で現在の版と新しい操作IDを送った。修正前の409、別の有効認証、通知と結果の混在、入力違い、別人、余分な項目、通信断では保留を維持した。
- 検証用コンテナを停止し、専用DBの一時接続設定を除去した。

## Findings

同じ認証で照会できる3種類の結果と、再ログイン時の保留解除通知を区別した。実ブラウザと稼働サーバーを使った通し試験は未実施。Rustの生成型 `BrowserTaskTaskAssignmentView` は列挙型になった。検証には `TaskAssignmentView::new` を使う。対象のControl PlaneとRunnerの製品コードには生成型を直接組み立てる箇所は見つからなかった。

## Follow-up

[取り込み後の確認](../../../../EXECUTION_ORDER.md#担当変更の追補契約を取り込んだ後の確認)で両利用側の固定依存と操作一覧を照合する。未マージ版への依存更新は行っていない。
