# AWOP-09-14-C0 タスクコメントの原子性

- Task: AWOP-09-14-C0
- Worker: Coordinator
- Attempt: G2の旧コメントDB試験との照合
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:19:50Z

## 実行結果

`f9c1ecf` の既存Browser実DB試験に、投稿でTask、依頼、状態履歴、Human Gate、会話結果を変更しない検査を加えた。2件を並行投稿し、両方が重複しない連番で保存された。専用DBの試験トリガーで新規コメントのコミットを失敗させると、既存コメントとTask状態が維持された。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存の `check_task_comments` を専用PostgreSQLで直接実行し、1件成功。同じコンテナの別DBでBrowser登録解除の2件を実行した。

## Findings

- 旧C0はINSERT失敗後の件数とTaskの4列を検査し、旧C1は公開HTTPの結果・状態・認可を検査する。候補のRust試験では、HTTPで投稿した後の状態と、コミット時の失敗によるコメントの保持を確認できた。[旧試験照合](../../../2026-12/08/20261208T090958Z-review-g2-comment-transaction-f9c1ecf-slot-1-attempt-01.md)
- 試験追加後のレビュー `finding-6` と `finding-7` でJevは `NO_FIX`。Coordinatorは対象試験の結果を確認し、挙動の修正は不要と判断した。

## Follow-up

- 他のDB回帰と同じCI実行で確認した後、対応する旧C0・C1のCI接続を整理する。
