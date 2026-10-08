# 03 RequestとTask Contract

- 対応要件：[03 用語、Request、Task Contract](../../requirements/03-request-contract.md)
- 実装計画：[IP-03 RequestとTask Contract](../../implementation-plan.md#ip-03-requestとtask-contract)
- 標準工数：45人日

## チケット

| ID | 題名 | 人日 | 依存 | ファイル |
| --- | --- | ---: | --- | --- |
| AWOP-03-01 | Request状態と非公開Conversation | 7 | AWOP-01-03、AWOP-01-04、AWOP-02-07 | [AWOP-03-01](./tickets/AWOP-03-01.md) |
| AWOP-03-02 | Requester Runner向けSupervisor契約 | 5 | AWOP-01-02、AWOP-02-01、AWOP-02-07 | [AWOP-03-02](./tickets/AWOP-03-02.md) |
| AWOP-03-03 | ClarifyingとContract Draft | 7 | AWOP-03-01、AWOP-03-02 | [AWOP-03-03](./tickets/AWOP-03-03.md) |
| ~~AWOP-03-04~~ | Task Contract必須Schema | 7 | AWOP-01-03、AWOP-02-02 | ~~[AWOP-03-04](./tickets/AWOP-03-04.md)~~ |
| AWOP-03-05 | 不可変VersionとApproval | 7 | AWOP-03-01、AWOP-03-04、AWOP-02-07 | [AWOP-03-05](./tickets/AWOP-03-05.md) |
| AWOP-03-06 | Contract、Plan、Task範囲包含検査 | 5 | AWOP-03-04、AWOP-03-05 | [AWOP-03-06](./tickets/AWOP-03-06.md) |
| AWOP-03-07 | 承認後の公開Projection | 4 | AWOP-03-05、AWOP-02-07 | [AWOP-03-07](./tickets/AWOP-03-07.md) |
| AWOP-03-08 | 再承認とWAITING連携 | 3 | AWOP-03-05、AWOP-03-06、AWOP-04-01 | [AWOP-03-08](./tickets/AWOP-03-08.md) |
| **合計** |  | **45** |  |  |

6人日以上のAWOP-03-01、AWOP-03-03、AWOP-03-04、AWOP-03-05は親チケットである。担当者は着手前に、対象と受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## 推奨順

1. AWOP-03-01、AWOP-03-02、AWOP-03-04は完了済み。
2. AWOP-03-03を進める。AWOP-03-05も完了済み。
3. AWOP-03-05完了済みのため、AWOP-03-06とAWOP-03-07を進める。
4. 領域04のTask状態契約が固定された後にAWOP-03-08を結合する。

## 着手状況（2026-09-13）

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-03-06 | DONE | `coordination/awop-03-06-03-07-04-02` | — |
| AWOP-03-08 | DONE | `coordination/awop-03-08-07-05-c0-12-02` | — |

## PRレビュー追補

親Ticketの標準工数へ二重計上しないPRレビュー修正Follow-upを管理する。#4のDB／API Integration Gate不足と、Contract Version追加／Approvalの競合は別Follow-upへ分離し、#5のrestore generation fallbackはSupervisor契約へ分離する。

| 親 | Follow-up | 人日 | 対象PR | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-03-05 | [AWOP-03-05-R1](./tickets/AWOP-03-05-R1-pr4-db-api-integration.md) | 4 | #4 | DONE |
| AWOP-03-02 | [AWOP-03-02-R1](./tickets/AWOP-03-02-R1-pr5-restore-generation.md) | 3 | #5 | DONE |
| AWOP-03-05 | [AWOP-03-05-R2](./tickets/AWOP-03-05-R2-pr4-ci-db-integration-gate.md) | 1 | #4 | DONE |
| AWOP-03-05 | [AWOP-03-05-R3](./tickets/AWOP-03-05-R3-pr4-version-approval-serialization.md) | 4 | #4 | DONE |
| AWOP-03-02 | [AWOP-03-02-R2](./tickets/AWOP-03-02-R2-pr5-result-reauthorization-and-clarify-contract.md) | 3 | #5 | DONE |

## マップを使った仕様検討（2026-10-07）

- [AWOP-03-09](./tickets/AWOP-03-09-repository-scope-assessment.md)：DONE。対象Repositoryを必要な変更だけに絞り、承認前に根拠を示す。D0（Protocol）→D1（Control Plane）／D2（Runner）／D3（Web）。
- [AWOP-03-10](./tickets/AWOP-03-10-chat-impact-analysis.md)：DONE。仕様チャットから手動で影響範囲を確認する。03-09の判断・承認とは別の読取専用機能で、Task・Mapへ自動反映しない。

## 領域外

- Supervisor、Worker、Task状態機械は領域04で扱い、Runner processとOperation Journalは領域05で扱う。
- Mapは領域08、Human GateとCancelは領域07、画面Componentは領域09で扱う。
- 横断E2EとRelease Evidenceは領域12で扱う。

- [AWOP-03-11](./tickets/AWOP-03-11-chat-review-modals.md)：DONE。準備できた影響結果・仕様をチャット返答から開き、モーダルで確認・仕様承認する。

- [AWOP-03-12](./tickets/AWOP-03-12-multi-repository-chat-references.md)：DONE。複数候補の仕様チャットでマップ参照を許可し、ローカル操作権限と分離する。

- [AWOP-03-13](./tickets/AWOP-03-13-progressive-planning-context.md)：DONE。完全Map snapshotとRunnerの概要・詳細ファイルで固定省略を除去した。D0/P→D1/C・D2/R、署名・公証済み0.1.43の配布・インストール更新済み。
- [AWOP-03-14](./tickets/AWOP-03-14-map-evidence-continuity.md)：DONE。確認済み根拠の引継ぎ・既存コピー版の復旧・未提供理由の区別を実装した。署名・公証済み0.1.44の配布・インストール更新済み。
- [AWOP-03-15](./tickets/AWOP-03-15-conversation-task-creation.md)：DONE。通常会話の仕様生成・回答解決・承認後のTask作成と失敗表示を接続。実DB91件・再適用2件成功、公証済みRunner0.1.46の配布・インストール更新済み。
- [AWOP-03-16](./tickets/AWOP-03-16-impact-review-delivery.md)：DONE。仕様確認時の影響確認表示、再接続時の結果配送、通信停止時の同じ操作の再確認を修正。Web33件・Server単体6件／実DB24件成功、稼働Sourceへ反映済み。
- [AWOP-03-17](./tickets/AWOP-03-17-review-modal-ui.md)：DONE。仕様と影響範囲の確認を同じチャットへ統合し、両モーダルの表示と操作を改善。関連67件・型検査・Lint・960px／390px表示確認成功、稼働Webへ反映済み。
- [AWOP-03-18](./tickets/AWOP-03-18-saved-specification-impact.md)：DONE。仕様作成時に影響範囲を同じ応答で生成・保存し、確認時は保存済み結果だけを読む。
- [AWOP-03-19](./tickets/AWOP-03-19-conversation-reply-recovery.md)：DONE。返信待ちの取得失敗・未送信を区別し、重複しない再試行を可能にする。
- [AWOP-03-20](./tickets/AWOP-03-20-repository-name-prose-boundary.md)：DONE。日本語に続く提供済みRepository名の誤検出を修正。118件成功、公証済みRunner0.1.48の配布・インストール更新済み。
