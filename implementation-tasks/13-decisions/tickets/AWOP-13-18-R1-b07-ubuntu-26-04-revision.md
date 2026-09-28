# AWOP-13-18-R1: B-07 Ubuntu 26.04 LTS改訂

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、[11](../../../requirements/11-release-plan.md) 19.1・19.5、[13](../../../requirements/13-decisions.md) B-07
- 対応AC：Release Readiness、Decision管理簿整合Gate
- 依存：AWOP-13-18（DONE）、B-07 Revision 2の運用担当決定とSecurity担当・Product責任者Review（2026-09-27に利用者が完了を確認）
- Execution Repository：`spec`
- Environment Profile：`none`

## 目的

実StagingのUbuntu 26.04.1 LTSとB-07のOS指定の不一致を解消し、B-07 Revision 2の承認値を要件・Decision管理簿・未完了Ticketへ一貫して反映する。

## Write Scope

- `requirements/10-deployment-and-quality.md`
- `requirements/11-release-plan.md`
- `requirements/13-decisions.md`
- `docs/adr/0002-database-table-definitions.md`
- `implementation-tasks/13-decisions/open-decisions.md`
- `implementation-tasks/13-decisions/ACTION-MATRICES.md`
- `implementation-tasks/13-decisions/QUALITY-DECISIONS.md`
- `implementation-tasks/10-deployment-and-quality/README.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-01-staging-tls.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-capacity-test.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C1-soak-capacity-decision.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-10-staging-https-entry.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-11-staging-services.md`

Workerは上記の前向きな参照だけを更新し、正式Ticketの状態・チェックボックス、`EXECUTION_ORDER.md`、DONEの`AWOP-13-18`、過去の承認履歴、製品コード、外部Resourceは変更しない。CoordinatorがこのTicketの状態と受入記録を管理する。既存の未Commit差分を保持し、同じFileの無関係な記録を上書きしない。

## 決定とEvidence

- 利用者は実StagingのUbuntu 26.04.1 LTSを確認し、KAGOYA 2 vCPU／2 GB／NVMe 200 GB、国内配置、日額28円・月額上限770円の日額・月額契約を確認した。Caddy v2.11.4、Web／Control Plane／PostgreSQLの配置とHTTP／HTTPSの結果は[AWOP-10-10](../../10-deployment-and-quality/tickets/AWOP-10-10-staging-https-entry.md)に記録した。
- 利用者は2026-09-27に、運用担当のOS改訂決定とSecurity担当・Product責任者の必須Reviewがすべて承認済みと回答した。Coordinatorの記録時刻は2026-09-27T12:13:12Z。B-07 Revision 1の承認履歴は維持する。
- 改訂値は初期VPSのOS系列を`Ubuntu Server 26.04 LTS`とする。実機のPoint Release `26.04.1`はEvidenceとして記録し、固定Contractにはしない。
- Ubuntu公式Release Notesは26.04 LTSの標準サポートを2031年までとし、KAGOYAは2026-05-20からKAGOYA CLOUD VPS向け26.04テンプレートを提供している。KAGOYA公開料金表の2 GB構成と料金は上記の値である。参照先はAWOP-10-10のB-07 Revision 2提案に記録した。

## 対象

- [x] B-07をRevision 2として承認日時、決定責任者、両Review、最終決定値、Decision Hash、追加の承認履歴を整合させる
- [x] OS系列だけをUbuntu Server 26.04 LTSへ変更し、VPS仕様・価格・Data配置、Domain、外部Backup、再検証・外部操作Gateを維持する
- [x] 要件、Decision表、ADRの前向きなB-07参照と未完了の影響TicketをRevision 2へ同期する
- [x] 実StagingのPoint Release、実更新・復旧・容量など未測定事項を受入済みに読み替えない

## 対象外

- VPSの再作成、OS Upgrade、Caddy Reload、Domain／DNS／TLS変更、契約・支払・Credential操作、外部Data送信
- B-04、B-08、B-09、VPS容量、Domain、Backup製品・暗号化・保持値の変更
- DONE TicketとRevision 1の歴史改変、AWOP-10-10またはAWOP-10-01の先行受入

## 受け入れ条件

- [x] B-07 Revision 2の現在値、Decision Hash、最新承認履歴が一致し、Revision 1履歴を保持する
- [x] `Ubuntu Server 24.04 LTS`が前向きな承認値として残らず、歴史的記録にだけ残る
- [x] OS以外のB-07承認条件と外部操作の個別承認Gateを維持する
- [x] 実Stagingの受入Gate、W25ローカルGate、容量・復旧検証の未完了状態を維持する
- [x] Write Scope外と他者の未Commit差分を変更しない

## 検証

- [x] 対象のOS・Revision・Decision Hash・承認履歴と未完了Ticketの参照整合を`rg`で確認する
- [x] `git diff --check`

## 実装メモ

仕様とDecisionの改訂だけを行う。Worker ReportにはSecret、Raw Log、絶対Pathを含めない。実Stagingの追加操作はAWOP-10-10以降の個別承認Gateに従う。

## Coordinator回収（2026-09-27、attempt 1）

Workerは実行Promptの「仕様Repository内はread-only」が本TicketのWrite Scopeと矛盾すると判断し、変更せず`partial`で終了した。Coordinatorは`spec`実行時だけ正式TicketのWrite Scope内を編集できるようPromptを修正した。`package.json`に存在しない`check:decisions`を検証欄から除き、参照整合と`git diff --check`を検証条件とする。Decision改訂は未着手のため`IN_PROGRESS`を維持する。

## Coordinator受入（2026-09-27、attempt 2）

Worker差分は指定した13ファイル内で、B-07の現行OSをUbuntu Server 26.04 LTSへ更新し、Revision 1の承認履歴を保持した。CoordinatorがDecision Hashを正規化入力から再計算し、現在値・最新履歴・要件文書の`sha256:925304cd60064bf44d5ea187bd81e62bff752455209b0ce62c215f5af4fb5cbd`一致、対象参照、`git diff --check`を確認した。実Stagingの受入、W25、容量・復旧検証、外部操作の個別承認は本Ticketの完了に含めない。
