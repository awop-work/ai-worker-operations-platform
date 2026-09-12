# 共通Workflowの入口

共通Skillの正本は仕様Repositoryの `.agents/skills/` に置く。この表のリンクはこのファイルからの相対Pathであり、Workerの実行先CWDからのPathではない。別Git rootで自動探索されることを前提にせず、Hostが示すこの入口から該当するSkillだけを読む。

| 依頼／作業 | 読むもの |
| --- | --- |
| 正式Ticketの分解、Group実装、統合・PR準備を調整する | [awop-ticket-delivery](../skills/awop-ticket-delivery/SKILL.md) |
| PRを要件・Ticket・実装・CIと照合してレビューする | [awop-pr-review](../skills/awop-pr-review/SKILL.md) |
| PRレビュー指摘を検証し、必要な修正を進める | [awop-pr-review-correction](../skills/awop-pr-review-correction/SKILL.md) |
| 保守性・可読性の評価やRefactorを依頼された | [readable-maintainable-code](../skills/readable-maintainable-code/SKILL.md) |

通常の割当実装は[Worker Role](worker.md)と実行先 `AGENTS.md` に従う。小さな修正をTicket分解や7観点レビューへ拡張しない。製品UI等の専門手順は所有Repository内のSkillを使う。

RoleとScopeはSkillを読んでも変わらない。WorkerがDelivery／Correctionを参照しても、Coordinator専用のDispatch・Ticket更新・受入・Remote操作を引き取らない。
