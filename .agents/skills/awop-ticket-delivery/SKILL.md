---
name: awop-ticket-delivery
description: Coordinate formal AWOP Ticket decomposition, grouped implementation, acceptance, and PR delivery. Use for the Ticket workflow; skip isolated edits and standalone PR reviews.
---

# AWOP Ticket Delivery

正式Ticketの要件・対象外・ACを保ったまま、実装と受入Evidenceを所有RepositoryのPRへつなぐ。正式Ticketが実行単位であり、同内容のTask JSONを作らない。担当範囲と書込み権限はユーザーの依頼から判断する。

## 必要な手順を選ぶ

| 作業 | 読むReference |
| --- | --- |
| 要件から親子Ticket・依存・ACを作る | [仕様抽出と分解](references/spec-and-decomposition.md) |
| 正式Ticket Groupの実装Branch・Worktreeを用意する | [Group Branch](references/group-branch-worktree.md) |
| Ticketの着手・受入・復旧を判断する | [Ticket Lifecycle](references/ticket-lifecycle.md) |
| Wave完了前の構造レビューを行う | [Wave Review](references/wave-review.md) |
| 検証計画・受入・再試行を判断する | [Validation Ownership](references/validation-ownership.md) |
| 成果を統合しCommit・Push・PRへ進める | [統合GateとPR](references/integration-gate-and-pr.md) |

一度に全Referenceを読まない。実装・検証・受入のうち、依頼された作業に該当する箇所だけを使う。

## 守る条件

- 依存・Decision・ACを確認し、親にない機能や推測の要件を子へ足さない。5人日を超える親は既存Ticket規約に従い分割する。
- 正式Ticket Groupの実装は専用Group Branchに集約する。仕様抽出・分解・ReviewだけにはBranch作成を要求しない。
- Write Scopeと他者差分を保護する。Scope競合や実質的な仕様矛盾は担当者間で確認し、通常の修正可能なTest失敗はそのTicket内で直す。
- 実装時の局所検証と最終統合Snapshotの回帰検証を分担する。DB・認可・競合等の必須Evidenceを全体CIへ曖昧に委譲しない。

完了はAC・実差分・必要Evidenceの確認と、依頼されたPRの引渡しで判断する。報告の提出だけでは完了としない。未確認事項と後続Gateを明記する。
