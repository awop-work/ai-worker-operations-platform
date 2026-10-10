---
name: awop-pr-review-correction
description: Validate AWOP PR review comments against requirements and formal Tickets, then deliver the necessary fixes. Use for review-comment corrections, not standalone review.
---

# AWOP PR Review Correction

レビューコメントを要件へ昇格させず、仕様根拠と現在の実装から必要な修正を判断する。

1. 対象PRのRepository、Base／Head SHA、Head Branch、コメント、CI、関連Ticketと必要な要件・ADRを確認する。既に解消済みの指摘や別PRの変更を二重に実装しない。
2. [レビュー判定表](references/review-decision-matrix.md)で、必須修正・正式Follow-up・仕様外／対応不要・未確定に分ける。要件が保存・表示だけなら未要求のExport等を追加しない。
2a. 分類に不確実性があるとき、またはPhase 2の評価データを収集するときは [Jev Decision Support](../awop-jev-decision-support/SKILL.md)の `review-requirement-violation` / `review-fix-necessity` を根拠付きで実行し、最終判定を別に記録する。Jevが修正不要と判断しても、確証のある要件違反やInvariant違反を放置しない。
**Jev helperのCLIはCoordinator専用**。Workerや単独のレビューAgentはJev CLIを直接実行せず、必要な証拠をCoordinatorへ伝えて判断させる。
3. 既存の実行Ticketで完結する修正はそのScope内で行う。完了済みScope、別責務、追加Gateに属する変更はCanonical AWOP IDの正式Follow-upに分ける。Goal・AC・ScopeのTask JSONを重複作成しない。
4. 開発用Coordinatorを使う場合だけ[Ticket Lifecycle](../../coordination/references/ticket-lifecycle.md)に従う。Workerは自身の実装と結果返却に限定する。
5. 指摘に対応する修正・否定系・競合・DB等を[Validation Ownership](../awop-ticket-delivery/references/validation-ownership.md)に沿って確認する。Test失敗や指摘だけでTicketを外部BLOCKEDにしない。
6. PR修正が依頼されている場合は元Head Branchへ、完成後のCommit・Pushまで[統合GateとPR](../awop-ticket-delivery/references/integration-gate-and-pr.md)に従って進める。コメント確認だけの依頼をPushや返信へ拡張しない。依頼済みの投稿・返信は同じ対象PRへ行う。

完了報告には指摘ごとの分類、根拠、修正／非修正理由、検証、最終Head・CI、未確認Gateを残す。MergeやForce Pushを修正工程へ含めない。
