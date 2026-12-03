# AWOP-10-18-C3-R4: 残存大型Facadeの厳格再審査

- 状態：DONE
- 優先度：P1
- 見積もり：1.5人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-R1、AWOP-10-18-C3-R2、AWOP-10-18-C3-R3、AWOP-10-18-C3-F1、AWOP-10-18-C3-F2、AWOP-10-18-C3-F3
- 対応要件：なし（Repository保守性の厳格再審査）
- 依存：AWOP-10-18-C3-R2、AWOP-10-18-C3-R3の受入済みSnapshot

## 目的

R2／R3適用後も残る1,000行超Facadeと800行以上のSource／Testを、単に「状態機械」「Contract」と呼んで維持せず、独立責務、Data所有、変更理由、信頼境界、Caller、Test境界を再審査する。追加分割が不変条件を壊すのか、単に既存実装を動かしたくないだけなのかを切り分け、必要な実装Follow-upを明確にする。

## Write Scope

- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R4/`

## 対象

- [x] 現行Snapshotで800行以上のSource／Testを再計測し、1,000行以上の全Fileを先に列挙する
- [x] 少なくとも次の残存1,000行超Facadeを、公開API単位の説明だけで終わらせず、method群・Data owner・副作用・変更理由・Test境界で再分類する
  - `src/local-runner/credential-lifecycle.ts`
  - `src/local-runner/transport-session.ts`
  - `src/control-server/invite/invite-lifecycle.ts`
- [x] 800〜999行のSource／Testについても、責務混在がないかを確認し、維持・分割・別監査の判定を記録する
- [x] 既存R1／F1〜F3の「現状維持」判定を再検証し、状態機械・Transaction・Security境界を理由にする場合は、分割すると壊れる具体的な不変条件を示す
- [x] 明確な責務混在があるFileには、公開入口を維持する非重複実装Follow-upのPath、依存、局所Validation、優先順位を提案する
- [x] Testについては、単なるcase数ではなく、fixture／setup／teardown、環境Gate、異なる契約境界の同居を確認する

## 対象外

- Product Source、Test、設定、Migration、Document、正式Ticket、既存Summaryの削除・分割・書換え
- 行数だけを理由にした公開Contract、Schema、認証・認可、Runner安全境界、Migration、Test意味の変更
- `implementation-tasks/runtime`、Git履歴、外部Service、依存Package、全体回帰Commandの反復
- 監査結果に基づく実装作業（別の正式Follow-up Ticketへ分離する）

## 受け入れ条件

- [x] 現行Snapshotの800行以上のSource／Testと1,000行以上の全Fileが漏れなく列挙されている
- [x] 1,000行超Facadeごとに、method群、Data owner、副作用、信頼境界、Caller、Test境界、不変条件、維持／分割判断が記録されている
- [x] 「状態機械」「Contract」「Facade」を理由にする維持判定が、独立責務の不存在または分割時の具体的な不変条件で裏付けられている
- [x] 800〜999行Fileにも、責務混在を見落とさない判定と、必要なら具体的なFollow-up候補がある
- [x] Testの維持／分割判断が、case数だけでなくfixture／環境Gate／契約境界へ対応付けられている
- [x] 不要なFile、import-only入口、到達不能な再Export、重複設定がないかを再確認している
- [x] Summaryに次の正式Ticketの非重複Scope、依存、局所Validation、優先順位が記録されている
- [x] Product挙動、公開Contract、Security境界、Schema、Migration、外部接続に変更がない
- [x] Write Scope外の差分がない

## 検証

- [x] `git ls-files`とText判定による行数・byte数の再計測
- [x] `rg`によるmethod／import／export／CallerとPackage／CI／tsconfig経路の突合
- [x] R1〜R3の判定・Summary・実差分との突合
- [x] `git diff --check`

## 実装メモ

今回の審査では、1,000行超を自動的に維持扱いにしない。逆に、security／transaction／state invariantを跨ぐ分割を行数削減のために提案しない。分割候補は、現在の公開入口を保ち、内部責務とTest境界だけを動かす最小Ticketとして記録する。不要性が証明できないFileは削除候補にしない。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Snapshot：`203b95a refactor: split draft and macOS host responsibilities`
- 起点：C3-R2／R3適用後も1,000行超Facadeが残るため、既存の維持判定を厳格に再検証する。実装は本Ticketでは行わない。
- 受入確認：Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R4/attempt-01/coordination-report.json`、Summary、実差分を突合した。変更はWrite Scope内のSummary 1件のみで、800行以上22件・1,000行以上5件の全件列挙、3 Facadeの不変条件に基づくMaintain／Follow-up判定、Test境界・入口・再Export・設定監査、局所Validation成功を確認した。全体Full Checkはaudit-only TicketのためIntegration Gate／PR CIへ委譲し、`_collect`後に受入する。
