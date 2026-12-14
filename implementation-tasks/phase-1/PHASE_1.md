# 第1フェーズのチケット

[全体の規約](../README.md) ｜ [第1リリースの要件](../../requirements/versions/v1/requirements-draft.md) ｜ [第2フェーズへ](../PHASE_2.md)

第1フェーズの正式チケットは **1,106件中、完了1,096件、取り消し10件、未完了0件**（2026-12-14）。01〜13のチケットと見積もりは当時の記録として残す。同じ受け入れ番号でも要件と判定は[リリース別](../13-decisions/TRACEABILITY.md)に扱う。

## 第2フェーズへの引き継ぎ

今回整理した15件はすべて `DONE`。うち5件は下表のチケットへ引き継ぎ、9件は第1フェーズでの追加対応を終了した。残る1件の[通常経路の結合試験](../04-workflow/tickets/AWOP-04-13-V1-production-continuity-test.md)は、第1フェーズの隔離DB・実プロセス・ローカルGitでの結果を受け入れた。現行版の通し試験とMac実機での復旧は[17-25-C2](../17-phase-2/tickets/AWOP-17-25-C2.md)、[17-25-C4](../17-phase-2/tickets/AWOP-17-25-C4.md)で確認する。

| 第1フェーズの完了チケット | 第2フェーズで確認する内容 | 引き継ぎ先 |
| --- | --- | --- |
| [AWOP-04-13-C5](../04-workflow/tickets/AWOP-04-13-C5-reapproved-task-plan-handoff.md) | 依頼者が再承認した後、担当者が停止中の自分のTaskの計画を見直し、新契約に対応付ける。 | [17-11-C3](../17-phase-2/tickets/AWOP-17-11-C3.md)、[17-11-C4](../17-phase-2/tickets/AWOP-17-11-C4.md) |
| [AWOP-04-13-C2](../04-workflow/tickets/AWOP-04-13-C2-recovery-controller.md) | 新計画と予約を照合し、一度だけ再開する。タイムアウトと実行失敗の再試行上限を検証する。 | [17-11-C4](../17-phase-2/tickets/AWOP-17-11-C4.md)、[17-23-C1](../17-phase-2/tickets/AWOP-17-23-C1.md) |
| [AWOP-10-09-C0](../10-deployment-and-quality/tickets/AWOP-10-09-C0-security-recovery-regression.md) | 隔離復元から切り戻し・VPS再起動までを通し、旧実行・旧資格情報の拒否と復旧時間を確認する。 | [17-20-C7](../17-phase-2/tickets/AWOP-17-20-C7.md)、[17-25-C5](../17-phase-2/tickets/AWOP-17-25-C5.md)、[17-25-C6](../17-phase-2/tickets/AWOP-17-25-C6.md) |
| [AWOP-04-13](../04-workflow/tickets/AWOP-04-13-production-workflow-continuity.md)（親） | 再承認から再開までの一連の動作、監査記録、統合後のマップ更新を確認する。 | [17-14-C5](../17-phase-2/tickets/AWOP-17-14-C5.md)、[17-16-C4](../17-phase-2/tickets/AWOP-17-16-C4.md)、[17-25-C2](../17-phase-2/tickets/AWOP-17-25-C2.md) |
| [AWOP-10-09](../10-deployment-and-quality/tickets/AWOP-10-09-security-recovery.md)（親） | 同一候補のセキュリティ試験と復旧演習の結果を照合する。 | [17-25-C3](../17-phase-2/tickets/AWOP-17-25-C3.md)、[17-25-C6](../17-phase-2/tickets/AWOP-17-25-C6.md) |

親2件の工数は子と重複して計上しない。再承認後の計画見直しから再開までを順に確認し、復旧演習は別に進める。実施順と受け入れ条件は[第2フェーズの着手順](../EXECUTION_ORDER.md)と引き継ぎ先の各チケットで管理する。

## 第1フェーズで追加対応を終了した項目

以下の9件は利用者の判断により終了した。未実施の検証は未実施のまま保持し、公開可否は対象リリースごとに判定する。

| 完了チケット | 項目 | 終了時の記録 |
| --- | --- | --- |
| [AWOP-05-10-R78](../05-local-runner/tickets/AWOP-05-10-R78-cli-chat-result-investigation.md) | 旧CLIの送信失敗 | 10月8日の原因は未確定。現行版の診断改善は確認済み。 |
| [AWOP-10-09-C1](../10-deployment-and-quality/tickets/AWOP-10-09-C1-technical-runbook-repro.md) | 技術運用手順書 | 実装担当者以外による実環境での再現は未確認。 |
| [AWOP-10-35](../10-deployment-and-quality/tickets/AWOP-10-35-ci-optimization.md) | CI高速化と保守性改善 | 子21件は受け入れ済み。追加の統合・比較は終了。 |
| [AWOP-11-01](../11-release-plan/tickets/AWOP-11-01-release-candidate.md) | リリース候補と機能凍結 | 第1リリースの候補の追跡を終了。 |
| [AWOP-11-03](../11-release-plan/tickets/AWOP-11-03-release-runbooks.md) | リリース運用手順書 | 既存の手順と実施記録を保存。 |
| [AWOP-11-04](../11-release-plan/tickets/AWOP-11-04-new-user-rehearsal.md) | 新規macOS利用者のリハーサル | 実演習と所要時間は未測定。 |
| [AWOP-11-06](../11-release-plan/tickets/AWOP-11-06-rerelease.md) | リリース阻害要因の修正と再リリース | 第1リリース向けの追加作業なし。 |
| [AWOP-12-07](../12-acceptance-scenarios/tickets/AWOP-12-07-security-recovery.md) | バックアップ・セキュリティ・外部通信の否定試験 | 局所試験と未実施の横断試験を区別して保存。 |
| [AWOP-12-08](../12-acceptance-scenarios/tickets/AWOP-12-08-evidence-report.md) | 受け入れ試験結果と検証報告書 | 未実施の結果は `NOT_RUN` を維持。 |

## ディレクトリ

| 領域 | ディレクトリ | 標準工数 |
| --- | --- | ---: |
| 01 システム境界と共通基盤 | [01-system-boundary](../01-system-boundary/) | 35人日 |
| 02 Project、認証、権限 | [02-project-access](../02-project-access/) | 60人日 |
| 03 RequestとTask Contract | [03-request-contract](../03-request-contract/) | 45人日 |
| 04 開発Workflow | [04-workflow](../04-workflow/) | 160人日 |
| 05 Local Runner | [05-local-runner](../05-local-runner/) | 156人日 |
| 06 Task受領とTask Group | [06-task-assignment](../06-task-assignment/) | 45人日 |
| 07 競合、範囲変更、Human Gate | [07-conflict-and-gates](../07-conflict-and-gates/) | 125人日 |
| 08 MapとRepository解析 | [08-maps](../08-maps/) | 80人日 |
| 09 Dashboard、内部API、Artifact | [09-interface-and-artifacts](../09-interface-and-artifacts/) | 115人日 |
| 10 デプロイと非機能要件 | [10-deployment-and-quality](../10-deployment-and-quality/) | 75人日 |
| 11 公開ベータ計画 | [11-release-plan](../11-release-plan/) | 25人日 |
| 12 受け入れシナリオ | [12-acceptance-scenarios](../12-acceptance-scenarios/) | 25人日 |
| 13 決定事項と設計開始条件 | [13-decisions](../13-decisions/) | 30人日 |
| **合計** |  | **976人日** |

## 実行順

着手・完了の状態は各チケット本文で確認する。 [2026-10-07時点の残作業記録](./REMAINING_TICKETS.md)

[チケット開始順](./EXECUTION_ORDER.md)に、既存チケットと継続的Repository衛生のFollow-upを含む並行開始Wave、決定Gate、契約Gateをまとめている。Waveは一斉開始日ではなく、各チケットの依存が揃う相対順として扱う。
