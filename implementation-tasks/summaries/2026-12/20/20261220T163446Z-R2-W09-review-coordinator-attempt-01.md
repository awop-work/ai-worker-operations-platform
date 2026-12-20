# R2-W09 先行作業が変更なしで完了した後の受領と、改善提案を採用したプロジェクトの削除

- Worker: Coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: workflow、control-plane、spec
- Updated At: 2026-12-20T16:34:46Z

## 実行結果

[Workflow #12](https://github.com/awop-work/awop-workflow/pull/12#pullrequestreview-6430857032) と [Control Plane #209](https://github.com/awop-work/awop-control-plane/pull/209#pullrequestreview-6430856905) の指摘を確認し、修正した。関連する[資料 #297](https://github.com/awop-work/ai-worker-operations-platform/pull/297#pullrequestreview-6430857323) は、追加2件を含めて [R2-W09](../../../EXECUTION_ORDER.md#r2-w09) の19件を確認した。

## 変更Path

- [AWOP-17-16-C10](../../../17-phase-2/tickets/AWOP-17-16-C10.md)　Workflow `8f245df8f4da` の `src/receipt_conflict_snapshot.rs` で、先行作業の完了に伴う版の差を扱う。同じ実行の検証・評価に加え、提出先を選んでいれば検証時の記録、同じ受領で確保した変更範囲の解放時刻を確認する。[初回](../../tickets/17-phase-2/AWOP-17-16-C10/20261220T152228Z-slot-1-attempt-01.md)、[レビュー](./20261220T155614Z-R2-W09-review-completion-slot-2-attempt-01.md)、[追加修正](../../tickets/17-phase-2/AWOP-17-16-C10/20261220T160937Z-slot-2-attempt-02.md)。
- [AWOP-17-18-C13](../../../17-phase-2/tickets/AWOP-17-18-C13.md)　Control Plane `c931e672fd63` の `project_deletion.rs` と `backup_projects.rs` で採用記録を依頼より先に処理する。履歴保護の移行で、操作と対象、期限、現権限と削除結果を確認する。[初回](../../tickets/17-phase-2/AWOP-17-18-C13/20261220T161050Z-slot-1-attempt-01.md)、[レビュー](./20261220T161731Z-R2-W09-review-erasure-slot-1-attempt-01.md)、[復元前の確認](../../tickets/17-phase-2/AWOP-17-18-C13/20261220T162937Z-slot-1-attempt-02.md)。

## 検証

- 専用のPostgreSQL 16で、先行作業を変更なしで完了させた。修正前は次の作業が候補に出なかった。修正後は照会と直接受領が成功し、提出先の証跡失効・予約解放の不一致・新しい競合は拒否された。受領試験7件が通り、前後で6表の件数は一致した。サーバー側の固定版と同梱ファイルを照合し、同じ7件とサーバーの4件を確認した。
- 削除試験10件、採用の移行とHTTP試験各1件が通った。別の2プロジェクトで同じ提案IDを使って採用し、一方の削除台帳への書き込みに失敗したときは両方の記録が残った。再試行で対象だけが消えた。削除前に取得した暗号化バックアップを復元しても、もう一方の採用記録と依頼IDは維持された。
- 履歴保護の移行だけが未完了でも復元処理が対象の表を返すことを再現した。修正後は台帳の適用前に拒否し、正常完了、未適用、取り消し済みを区別した。現行版、採用の移行前、履歴保護の移行直前の3種類で復元に成功した。整形、Clippy、差分検査も通った。

## Findings

通常のWebとRunnerの受領は1リポジトリに限られる。試験では2つ目の開始記録を用意し、どちらが先に完了しても後続を受領できた。一方の完了後に他方だけを再実装する操作は通常の受領経路では検証できていない。

## Follow-up

取り込み時にWorkflowのコミットが変わる場合は、サーバーの固定版をそろえて再検証する。問い合わせの扱いは[削除と匿名化](../../../17-phase-2/tickets/AWOP-17-19-C4.md)で追う。既存DB、実際のS3、配布環境は使用していない。
