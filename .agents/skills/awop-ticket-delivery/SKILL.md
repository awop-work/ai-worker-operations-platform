---
name: awop-ticket-delivery
description: Coordinate formal AWOP Ticket decomposition, grouped implementation, acceptance, and PR delivery. Use for the Ticket workflow; skip isolated edits and standalone PR reviews.
---

# AWOP Ticket Delivery

正式Ticketの要件・対象外・ACを保ったまま、実装と受入Evidenceを所有RepositoryのPRへつなぐ。正式Ticketが実行単位であり、同内容のTask JSONを作らない。Roleと書込み権限は依頼およびHostの割当から引き継ぐ。

## 必要な手順を選ぶ

| 作業 | 読むReference |
| --- | --- |
| 要件から親子Ticket・依存・ACを作る | [仕様抽出と分解](references/spec-and-decomposition.md) |
| 正式Ticket Groupの実装Branch・Worktreeを用意する | [Group Branch](references/group-branch-worktree.md) |
| CoordinatorでDispatch・回収・Wave完了を調整する | [WorkerとCoordination](references/worker-and-coordination.md) |
| 検証計画・Worker受入・retryを判断する | [Validation Ownership](references/validation-ownership.md) |
| 成果を統合しCommit・Push・PRへ進める | [統合GateとPR](references/integration-gate-and-pr.md) |

一度に全Referenceを読まない。割当WorkerはCoordinatorの管理作業を引き取らず、自分の実装・検証に該当する箇所だけを使う。

## 守る条件

- 依存・Decision・ACを確認し、親にない機能や推測の要件を子へ足さない。5人日を超える親は既存Ticket規約に従い分割する。
- 正式Ticket Groupの実装は専用Group Branchに集約する。仕様抽出・分解・ReviewだけにはBranch作成を要求しない。
- Write Scopeと他者差分を保護する。Scope競合や実質的な仕様矛盾はCoordinatorへ返し、通常の修正可能なTest失敗はそのTicket内で直す。
- Workerの局所検証と最終統合Snapshotの回帰検証を分担する。DB・認可・競合等の必須Evidenceを全体CIへ曖昧に委譲しない。

完了はWorkerのReport提出ではなく、CoordinatorによるAC・実差分・必要Evidenceの確認と、依頼されたPRの引渡しで判断する。未確認事項と後続Gateを明記する。
