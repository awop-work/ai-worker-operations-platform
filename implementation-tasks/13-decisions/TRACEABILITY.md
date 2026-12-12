# リリース別の要件IDとP0の実装・テスト対応表

[第1リリース](#第1リリースの要件id) ｜ [第2リリース](#第2リリースの要件id) ｜ [P0の実装と検証](#master-traceability) ｜ [テストケース](#awop-12-01-test-case-registry)

## ID規約

仕様と合格条件は、対象リリースの要件本文と同じ版の決定事項を正本とする。P0については、要件から実装チケット、テスト、検証結果をたどれる。

- 要件はリリースと `REQ-*` の組で識別する。章のIDは `REQ-文書番号-章番号`、受け入れ条件のIDは `REQ-12-20-連番` とする。削除したIDを別の要件に再利用しない。
- 同じIDでも版によって合格条件が異なる。たとえば `REQ-12-20-12` でノードの対応を確定できない場合、[第1リリース](../../requirements/versions/v1/requirements/12-acceptance-scenarios.md#ac-12-map-change-approval)では承認を求め、[第2リリース](../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新)では確定版を維持し、承認依頼を作らない。
- `awop-ops` の `npm run check:traceability` は、各版の見出しにある `awop-requirement-id` と各表のID・参照先を照合する。P0の実装・テスト対応の検査には第1リリースの表だけを使う。

## 要件ID Registry

### 第1リリースの要件ID

[第1リリースの要件目次](../../requirements/versions/v1/requirements-draft.md)と[当時の決定事項](../../requirements/versions/v1/requirements/13-decisions.md)を参照する。P0の実装、テスト、証跡はこの版に紐づける。

| Requirement ID | Source | Scope |
| --- | --- | --- |
| REQ-01-01 | `requirements/versions/v1/requirements/01-overview.md` 1章 | 文書の位置付け |
| REQ-01-02 | `requirements/versions/v1/requirements/01-overview.md` 2章 | サービスの目的 |
| REQ-01-03 | `requirements/versions/v1/requirements/01-overview.md` 3章 | システム境界 |
| REQ-02-04 | `requirements/versions/v1/requirements/02-project-access.md` 4章 | Project、ユーザー、権限 |
| REQ-03-05 | `requirements/versions/v1/requirements/03-request-contract.md` 5章 | 用語とデータ単位 |
| REQ-03-06 | `requirements/versions/v1/requirements/03-request-contract.md` 6章 | RequestとTask Contract |
| REQ-04-07 | `requirements/versions/v1/requirements/04-workflow.md` 7章 | 開発Workflow |
| REQ-05-08 | `requirements/versions/v1/requirements/05-local-runner.md` 8章 | Local Runner |
| REQ-06-09 | `requirements/versions/v1/requirements/06-task-assignment.md` 9章 | Task受領とTask Group |
| REQ-07-10 | `requirements/versions/v1/requirements/07-conflict-and-gates.md` 10章 | 競合判定と排他制御 |
| REQ-07-11 | `requirements/versions/v1/requirements/07-conflict-and-gates.md` 11章 | 実行中の範囲変更とTask分割 |
| REQ-07-12 | `requirements/versions/v1/requirements/07-conflict-and-gates.md` 12章 | BLOCKEDとHuman Gate |
| REQ-08-13 | `requirements/versions/v1/requirements/08-maps.md` 13章 | Repository Map、Code Graph、Impact Map |
| REQ-09-14 | `requirements/versions/v1/requirements/09-interface-and-artifacts.md` 14章 | Dashboardと操作画面 |
| REQ-09-15 | `requirements/versions/v1/requirements/09-interface-and-artifacts.md` 15章 | 内部APIと外部連携 |
| REQ-09-16 | `requirements/versions/v1/requirements/09-interface-and-artifacts.md` 16章 | Artifact、State、監査 |
| REQ-10-17 | `requirements/versions/v1/requirements/10-deployment-and-quality.md` 17章 | デプロイ構成 |
| REQ-10-18 | `requirements/versions/v1/requirements/10-deployment-and-quality.md` 18章 | 非機能要件 |
| REQ-11-19 | `requirements/versions/v1/requirements/11-release-plan.md` 19章 | ハッカソン向け公開ベータ |
| REQ-12-20 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` 20章 | 受け入れシナリオ |
| REQ-12-20-01 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-01 | Requestの非公開と公開 |
| REQ-12-20-02 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-02 | RequestからDONEまで |
| REQ-12-20-03 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-03 | 二重受領の防止 |
| REQ-12-20-04 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-04 | 仕様競合 |
| REQ-12-20-05 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-05 | APIの協調変更 |
| REQ-12-20-06 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-06 | Taskの明示担当と受領権限 |
| REQ-12-20-07 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-07 | 依存待ちと別Task |
| REQ-12-20-08 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-08 | Runner切断 |
| REQ-12-20-09 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-09 | Baseline Map |
| REQ-12-20-10 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-10 | Private Repository |
| REQ-12-20-11 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-11 | Human Gateのエスカレーション |
| REQ-12-20-12 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-12 | Map Change Approval |
| REQ-12-20-13 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-13 | Finalizer |
| REQ-12-20-14 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-14 | Remote基準BranchとDONE |
| REQ-12-20-15 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-15 | Conflict Engineの判定境界 |
| REQ-12-20-16 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-16 | Explore Taskの正常終了 |
| REQ-12-20-17 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-17 | Backup復元後の旧実行拒否 |
| REQ-12-20-18 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-18 | Cancel Review |
| REQ-12-20-19 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-19 | Supervisorの実行先 |
| REQ-12-20-20 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-20 | メール招待 |
| REQ-12-20-21 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-21 | 外部送信とSecret検査 |
| REQ-12-20-22 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-22 | Human Gateの差し戻し |
| REQ-12-20-23 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` 20.1 | 共通の安全確認 |
| REQ-12-20-24 | `requirements/versions/v1/requirements/12-acceptance-scenarios.md` AC-23 | Project Repository所有と公平な負荷境界 |
| REQ-13-21 | `requirements/versions/v1/requirements/13-decisions.md` 21章 | 決定時期別の整理 |
| REQ-13-22 | `requirements/versions/v1/requirements/13-decisions.md` 22章 | レビュー後の実装前確認 |

### 第2リリースの要件ID

[機能別の索引](../../requirements/README.md#機能から探す)と[第2リリースの公開条件](../../requirements/11-release-plan.md)から、現行の要件と受け入れシナリオを確認する。以下は参照先の一覧であり、P0の実装・テスト・合否は引き継がない。

| Requirement ID | Source | Scope |
| --- | --- | --- |
| REQ-01-01 | `requirements/01-overview.md` 1章 | 文書の位置付け |
| REQ-01-02 | `requirements/01-overview.md` 2章 | サービスの目的 |
| REQ-01-03 | `requirements/01-overview.md` 3章 | システム境界 |
| REQ-02-04 | `requirements/02-project-access.md` 4章 | Project、ユーザー、権限 |
| REQ-03-05 | `requirements/03-request-contract.md` 5章 | 用語とデータ単位 |
| REQ-03-06 | `requirements/03-request-contract.md` 6章 | RequestとTask Contract |
| REQ-04-07 | `requirements/04-workflow.md` 7章 | 開発Workflow |
| REQ-05-08 | `requirements/05-local-runner.md` 8章 | Local Runner |
| REQ-06-09 | `requirements/06-task-assignment.md` 9章 | Task受領とTask Group |
| REQ-07-10 | `requirements/07-conflict-and-gates.md` 10章 | 競合判定と排他制御 |
| REQ-07-11 | `requirements/07-conflict-and-gates.md` 11章 | 実行中の範囲変更とTask分割 |
| REQ-07-12 | `requirements/07-conflict-and-gates.md` 12章 | BLOCKEDとHuman Gate |
| REQ-08-13 | `requirements/08-maps.md` 13章 | Repository Map、Code Graph、Impact Map |
| REQ-09-14 | `requirements/09-interface-and-artifacts.md` 14章 | Dashboardと操作画面 |
| REQ-09-15 | `requirements/09-interface-and-artifacts.md` 15章 | 内部APIと外部連携 |
| REQ-09-16 | `requirements/09-interface-and-artifacts.md` 16章 | Artifact、State、監査 |
| REQ-10-17 | `requirements/10-deployment-and-quality.md` 17章 | デプロイ構成 |
| REQ-10-18 | `requirements/10-deployment-and-quality.md` 18章 | 非機能要件 |
| REQ-11-19 | `requirements/11-release-plan.md` 19章 | 第2リリースの公開条件 |
| REQ-12-20 | `requirements/12-acceptance-scenarios.md` 20章 | 受け入れシナリオ |
| REQ-12-20-01 | `requirements/12-acceptance-scenarios.md` AC-01 | Requestの非公開と公開 |
| REQ-12-20-02 | `requirements/12-acceptance-scenarios.md` AC-02 | RequestからDONEまで |
| REQ-12-20-03 | `requirements/12-acceptance-scenarios.md` AC-03 | 二重受領の防止 |
| REQ-12-20-04 | `requirements/12-acceptance-scenarios.md` AC-04 | 仕様競合 |
| REQ-12-20-05 | `requirements/12-acceptance-scenarios.md` AC-05 | APIの協調変更 |
| REQ-12-20-06 | `requirements/12-acceptance-scenarios.md` AC-06 | Taskの明示担当と受領権限 |
| REQ-12-20-07 | `requirements/12-acceptance-scenarios.md` AC-07 | 依存待ちと別Task |
| REQ-12-20-08 | `requirements/12-acceptance-scenarios.md` AC-08 | Runner切断 |
| REQ-12-20-09 | `requirements/12-acceptance-scenarios.md` AC-09 | Baseline Map |
| REQ-12-20-10 | `requirements/12-acceptance-scenarios.md` AC-10 | Private Repository |
| REQ-12-20-11 | `requirements/12-acceptance-scenarios.md` AC-11 | Human Gateのエスカレーション |
| REQ-12-20-12 | `requirements/12-acceptance-scenarios.md` AC-12 | 構成マップの増分更新 |
| REQ-12-20-13 | `requirements/12-acceptance-scenarios.md` AC-13 | Finalizer |
| REQ-12-20-14 | `requirements/12-acceptance-scenarios.md` AC-14 | Remote基準BranchとDONE |
| REQ-12-20-15 | `requirements/12-acceptance-scenarios.md` AC-15 | Conflict Engineの判定境界 |
| REQ-12-20-16 | `requirements/12-acceptance-scenarios.md` AC-16 | Explore Taskの正常終了 |
| REQ-12-20-17 | `requirements/12-acceptance-scenarios.md` AC-17 | Backup復元後の旧実行拒否 |
| REQ-12-20-18 | `requirements/12-acceptance-scenarios.md` AC-18 | Cancel Review |
| REQ-12-20-19 | `requirements/12-acceptance-scenarios.md` AC-19 | Supervisorの実行先 |
| REQ-12-20-20 | `requirements/12-acceptance-scenarios.md` AC-20 | メール招待 |
| REQ-12-20-21 | `requirements/12-acceptance-scenarios.md` AC-21 | 外部送信とSecret検査 |
| REQ-12-20-22 | `requirements/12-acceptance-scenarios.md` AC-22 | Human Gateの差し戻し |
| REQ-12-20-23 | `requirements/12-acceptance-scenarios.md` 20.1 | 共通の安全確認 |
| REQ-12-20-24 | `requirements/12-acceptance-scenarios.md` AC-23 | Project Repository所有と公平な負荷境界 |
| REQ-13-21 | `requirements/13-decisions.md` 21章 | 決定時期別の整理 |
| REQ-13-22 | `requirements/13-decisions.md` 22章 | 設計と公開の前に確認する事項 |
| REQ-12-20-25 | `requirements/12-acceptance-scenarios.md` [受け入れ例24](../../requirements/12-acceptance-scenarios.md#ac-24-markdownからの依頼作成) | Markdownからの依頼作成 |
| REQ-12-20-26 | `requirements/12-acceptance-scenarios.md` [受け入れ例25](../../requirements/12-acceptance-scenarios.md#ac-25-候補の順序と実行先) | 候補の順序と実行先 |
| REQ-12-20-27 | `requirements/12-acceptance-scenarios.md` [受け入れ例26](../../requirements/12-acceptance-scenarios.md#ac-26-自動修正と担当者の再指示) | 自動修正と担当者の再指示 |
| REQ-12-20-28 | `requirements/12-acceptance-scenarios.md` [受け入れ例27](../../requirements/12-acceptance-scenarios.md#ac-27-専門性と実行権限) | 専門性と実行権限 |
| REQ-12-20-29 | `requirements/12-acceptance-scenarios.md` [受け入れ例28](../../requirements/12-acceptance-scenarios.md#ac-28-範囲追加と契約変更) | 範囲追加と契約変更 |
| REQ-12-20-30 | `requirements/12-acceptance-scenarios.md` [受け入れ例29](../../requirements/12-acceptance-scenarios.md#ac-29-担当者への通知と既読) | 担当者への通知と既読 |
| REQ-12-20-31 | `requirements/12-acceptance-scenarios.md` [受け入れ例30](../../requirements/12-acceptance-scenarios.md#ac-30-runnerの導入と更新) | Runnerの導入と更新 |
| REQ-12-20-32 | `requirements/12-acceptance-scenarios.md` [受け入れ例31](../../requirements/12-acceptance-scenarios.md#ac-31-github-appと本人の権限) | GitHub Appと本人の権限 |
| REQ-12-20-33 | `requirements/12-acceptance-scenarios.md` [受け入れ例32](../../requirements/12-acceptance-scenarios.md#ac-32-改善解析と提案の採用) | 改善解析と提案の採用 |
| REQ-12-20-34 | `requirements/12-acceptance-scenarios.md` [受け入れ例33](../../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付) | 報告の取消しと受付 |
| REQ-12-20-35 | `requirements/12-acceptance-scenarios.md` [受け入れ例34](../../requirements/12-acceptance-scenarios.md#ac-34-構成マップの再解析と閲覧) | 構成マップの再解析と閲覧 |
| REQ-12-20-36 | `requirements/12-acceptance-scenarios.md` [受け入れ例35](../../requirements/12-acceptance-scenarios.md#ac-35-削除保留とバックアップ) | 削除保留とバックアップ |
| REQ-12-20-37 | `requirements/12-acceptance-scenarios.md` [受け入れ例36](../../requirements/12-acceptance-scenarios.md#ac-36-配布とセッションの失効) | 配布とセッションの失効 |
| REQ-12-20-38 | `requirements/12-acceptance-scenarios.md` [受け入れ例37](../../requirements/12-acceptance-scenarios.md#ac-37-git操作の再送と監査) | Git操作の再送と監査 |
| REQ-12-20-39 | `requirements/12-acceptance-scenarios.md` [受け入れ例38](../../requirements/12-acceptance-scenarios.md#ac-38-解析の集中とproject間の公平性) | 解析の集中とProject間の公平性 |
| REQ-15-23 | `requirements/15-improvement-proposals.md` 23章 | 顧客Projectの改善提案と実施（[受け入れ例32](../../requirements/12-acceptance-scenarios.md#ac-32-改善解析と提案の採用)） |
| REQ-16-24 | `requirements/16-awop-feedback.md` 24章 | AWOPへの報告と本体の改善（[受け入れ例33](../../requirements/12-acceptance-scenarios.md#ac-33-報告の取消しと受付)） |

## Master Traceability

この表と下のテストケース、P0章の実装・検証は[第1リリースの要件ID](#第1リリースの要件id)に対応する。受け入れ条件は[第1リリースの本文](../../requirements/versions/v1/requirements/12-acceptance-scenarios.md)で確認する。

`Evidence State` は、実行前の成果物計画を `PLANNED`、一部の実行結果だけを登録した状態を `PARTIAL`、対象ACの実行結果と保存先が揃った状態だけを `EXECUTED` とする。現在のAC判定は全件 `NOT_ACCEPTED` であり、未実装または未実行の予定Testを成功Evidenceとして扱わない。

| Target / Requirement ID | A/B/C | AWOP implementation | Test / coverage entry | Evidence (planned) | Evidence State | Executed Evidence | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 / REQ-12-20-01 | A-08, A-16, A-20, A-21, B-02 | `AWOP-03-01`, `AWOP-03-04`, `AWOP-03-05`, `AWOP-09-04` | `AWOP-12-03`, `AWOP-12-08` | `AWOP-12-03` fixture、公開Projection、招待Test結果 | PLANNED | - | NOT_ACCEPTED |
| AC-02 / REQ-12-20-02 | A-06, A-07, A-08, A-14, C-05 | `AWOP-04-08`, `AWOP-04-09`, `AWOP-04-10`, `AWOP-04-11`, `AWOP-08-07` | `AWOP-12-06`, `AWOP-12-08` | Remote統合、DONE条件、Demo連続結果 | PLANNED | - | NOT_ACCEPTED |
| AC-03 / REQ-12-20-03 | A-02, A-08, B-01, C-02 | `AWOP-04-01`, `AWOP-06-01`, `AWOP-06-02`, `AWOP-06-04`, `AWOP-09-03` | `AWOP-12-04` | Claim、Lease、Reservationの競合Test結果 | PLANNED | - | NOT_ACCEPTED |
| AC-04 / REQ-12-20-04 | A-04, A-08, C-07 | `AWOP-03-03`, `AWOP-07-04`, `AWOP-07-06`, `AWOP-07-07`, `AWOP-09-03` | `AWOP-12-04` | Conflict ReviewとHuman Gateの分岐Test結果 | PLANNED | - | NOT_ACCEPTED |
| AC-05 / REQ-12-20-05 | A-04, A-08, A-15, C-01 | `AWOP-07-01`, `AWOP-07-02`, `AWOP-07-04`, `AWOP-08-05` | `AWOP-12-02`, `AWOP-12-04` | Repository横断fixtureと未登録依存の保留結果 | PLANNED | - | NOT_ACCEPTED |
| AC-06 / REQ-12-20-06 | A-01, A-08, B-02 | `AWOP-02-03`, `AWOP-06-01`, `AWOP-06-04`, `AWOP-09-04`, `AWOP-13-14` | `AWOP-12-03` | 明示Assignee、Membership／Role／Permission、Viewer拒否、子Task別割当のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-07 / REQ-12-20-07 | A-02, A-08, A-09, B-08, C-02, C-03, C-04 | `AWOP-05-09`, `AWOP-06-06`, `AWOP-06-08`, `AWOP-09-03` | `AWOP-12-05` | WAITING、実行枠解放、再開優先度のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-08 / REQ-12-20-08 | A-02, A-08, A-09, A-10, A-13, A-18, B-03, B-06, B-08, C-06 | `AWOP-01-02`, `AWOP-04-02`, `AWOP-05-06`, `AWOP-05-09`, `AWOP-06-06`, `AWOP-10-04` | `AWOP-12-05`, `AWOP-12-06`, `AWOP-12-07` | Heartbeat、停止、再接続、旧Execution拒否、Cancel後の合計4 attempt・5秒間隔・`PAUSED`・`CANCEL_CLEANUP_FAILED`・手動再試行・安全な画面表示の障害結果 | PLANNED | - | NOT_ACCEPTED |
| AC-09 / REQ-12-20-09 | A-03, A-08, C-01 | `AWOP-08-01`, `AWOP-08-02`, `AWOP-08-05`, `AWOP-08-06`, `AWOP-08-07` | `AWOP-12-02`, `AWOP-12-03` | 初期解析、Impact、増分MapのTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-10 / REQ-12-20-10 | A-05, A-08, A-11, A-12, A-22, B-03, B-04, C-01 | `AWOP-05-07`, `AWOP-05-08`, `AWOP-09-08`, `AWOP-09-09`, `AWOP-09-10` | `AWOP-12-07` | Private境界、Preview、Secret隔離、共有Audit、Project 1 GiB・添付25 MiB・構造化Artifact1 MiB、AES-256-GCM、鍵非保存、Metadata／Audit保持のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-11 / REQ-12-20-11 | A-04, A-08, A-24, C-08 | `AWOP-04-04`, `AWOP-07-07`, `AWOP-07-08`, `AWOP-07-10`, `AWOP-09-04` | `AWOP-12-03` | Human Gateの停止、Escalation、履歴のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-12 / REQ-12-20-12 | A-03, A-06, A-08, A-14, C-05 | `AWOP-04-08`, `AWOP-04-09`, `AWOP-04-11`, `AWOP-08-07` | `AWOP-12-06`, `AWOP-12-08` | Verified Impact、Map Change ApprovalのTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-13 / REQ-12-20-13 | A-06, A-08, A-10, A-14, A-23, B-05, C-05 | `AWOP-04-08`, `AWOP-04-09`, `AWOP-04-10`, `AWOP-09-04`, `AWOP-09-10` | `AWOP-12-06` | 通常Project三操作OFF、Demo Project三操作ON、独立設定、明示設定前の自動書込み禁止、OFF時の同じFinalizer手動実行、Commit→Push→Draft PR順序、Snapshot照合・Operation ID・再送・Audit・安全停止のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-14 / REQ-12-20-14 | A-06, A-07, A-08, A-14, C-02, C-05 | `AWOP-04-11`, `AWOP-05-09`, `AWOP-08-07`, `AWOP-09-05` | `AWOP-12-06`, `AWOP-12-08` | Remote基準Branch、Integration Evidence、DONE否定条件 | PLANNED | - | NOT_ACCEPTED |
| AC-15 / REQ-12-20-15 | A-03, A-04, A-08, A-15, C-01, C-07 | `AWOP-04-04`, `AWOP-07-01`, `AWOP-07-02`, `AWOP-07-04`, `AWOP-08-05` | `AWOP-12-02`, `AWOP-12-04` | 同一入力の決定性、未登録依存、Explore境界のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-16 / REQ-12-20-16 | A-02, A-04, A-08, A-15, A-17, C-04 | `AWOP-04-03`, `AWOP-04-04`, `AWOP-07-04` | `AWOP-12-03` | Explore TaskのEvidence充足とDONE条件のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-17 / REQ-12-20-17 | A-02, A-05, A-08, A-09, A-10, A-11, A-18, B-01, B-04, B-06, B-07, C-03, C-06 | `AWOP-01-04`, `AWOP-01-15`, `AWOP-01-16`, `AWOP-01-17`, `AWOP-05-09`, `AWOP-05-10`, `AWOP-09-02`, `AWOP-10-03`, `AWOP-10-03-C0`, `AWOP-10-03-C1`, `AWOP-10-04`, `AWOP-10-05`, `AWOP-10-08`, `AWOP-10-08-C1`, `AWOP-13-18`, `AWOP-13-22` | `AWOP-12-05`, `AWOP-12-07` | `operations/recovery/rollback-recovery-decision.md`の停止継続／Application Rollback／Forward修正／Backup Restore判断、`operations/backup/control-plane-recovery.md`の復旧順序・RTO測定境界、Restore世代、B-07承認済みのKAGOYA構成・国内Data配置、Amazon S3 Standard東京（`ap-northeast-1`）のBlock Public Access・SSE-S3・TLS・最小権限IAM・既存Application側AES-256-GCM送信前暗号化・料金確認、同じ整合点での12時間ごとBackup、RPO最大12時間、直近5成功世代、6世代目成功後の最古削除、失敗時の最終成功世代保持、削除記録再適用、旧Session・Command・Result拒否、B-06承認済みVersion付きZIP・対応環境・checksum・署名・notarization確認のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-18 / REQ-12-20-18 | A-08, A-13, A-19, B-03, C-03 | `AWOP-05-09`, `AWOP-07-11`, `AWOP-07-12`, `AWOP-07-12-R1`, `AWOP-07-12-R2`, `AWOP-07-12-R3`, `AWOP-07-12-R4`, `AWOP-07-12-R5`, `AWOP-09-03` | `AWOP-12-05`, `AWOP-12-06` | CANCELING、Remote確認、二択Review、durable handoff、server-owned target、Close-before-Delete、atomic terminal、Revert binding、Cancel済みTaskの再接続後ローカル整理と安全な失敗表示のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-19 / REQ-12-20-19 | A-08, A-20 | `AWOP-03-02`, `AWOP-04-03`, `AWOP-06-07`, `AWOP-07-06`, `AWOP-09-04` | `AWOP-12-03` | Claim前後のSupervisor Runnerと待機理由のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-20 / REQ-12-20-20 | A-08, A-11, A-21, A-22, B-02, B-07, C-08 | `AWOP-02-01`, `AWOP-02-05`, `AWOP-02-06`, `AWOP-09-07` | `AWOP-12-02`, `AWOP-12-07` | 招待期限、Identity、Code一回性、最小Mail PayloadのTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-21 / REQ-12-20-21 | A-05, A-08, A-12, A-22, B-03, B-04, B-06, B-08, C-06 | `AWOP-05-01`, `AWOP-05-07`, `AWOP-05-08`, `AWOP-09-08`, `AWOP-09-09` | `AWOP-12-07` | Secret Scanner、Provider許可、外部通信拒否のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-22 / REQ-12-20-22 | A-08, A-16, A-24, C-08 | `AWOP-03-05`, `AWOP-03-08`, `AWOP-07-07`, `AWOP-07-08`, `AWOP-07-10`, `AWOP-09-04` | `AWOP-12-03` | 差し戻し理由、対応Task、同一Gate再提出のTest結果 | PLANNED | - | NOT_ACCEPTED |
| AC-23 / REQ-12-20-24 | A-08, A-11, A-15, A-25, B-09 | `AWOP-02-09`, `AWOP-06-09`, `AWOP-10-08`, `AWOP-10-08-C0`, `AWOP-10-08-C1` | `AWOP-12-02`, `AWOP-12-04`, `AWOP-12-05`, `AWOP-12-07` | Canonical Identity登録競争、Alias衝突、非開示、unregister／register安全Gate、Forkの同一／別Project独立所属と同一ProjectだけのRepository横断Conflict／FIFO、Project・サービス全体のQueue上限、Safety operation予約、Project公平性、2 GB／4 GB実測とB-09 Decision Gate | PLANNED | - | NOT_ACCEPTED |
| 20.1 / REQ-12-20-23 | A-02, A-05, A-08, A-10, A-11, A-12, A-13, A-14, A-18, A-19, A-22, A-25, B-01, B-02, B-03, B-04, B-05, B-06, B-07, B-08, B-09, C-03, C-05, C-06, C-08 | `AWOP-01-04`, `AWOP-02-07`, `AWOP-02-09`, `AWOP-05-07`, `AWOP-05-09`, `AWOP-05-10`, `AWOP-06-09`, `AWOP-09-08`, `AWOP-10-01`, `AWOP-10-03`, `AWOP-10-08`, `AWOP-13-18`, `AWOP-13-22` | `AWOP-12-05`, `AWOP-12-07` | 通常Projectの三つのGit自動操作を明示設定前に開始しないこと、後段設定で前段未完了を自動補完・迂回しないことを含む共通安全確認（Snapshot照合、Operation ID、再送、Audit、安全停止）、Canonical Repository ownershipの登録・移動・非開示、Project・サービス全体Admission、Safety operation予約、Project公平性、B-06の対応環境・Version付きZIP・Node.js 24 runtime・checksum・署名・notarization確認・User scope lifecycleの否定Testと再送・復旧Evidence、B-07のKAGOYA・Porkbun・Amazon S3 Standard東京のBackup条件と個別外部操作Gate | PLANNED | - | NOT_ACCEPTED |

## AWOP-12-01 Test Case Registry

AWOP-12-03では、既存25 canonical Test Case IDを唯一のIdentityとして、実行契約と実行結果を同じRegistryで管理する。Execution ClassはAUTOMATED、REAL_MACOS、MANUAL、ResultはPASS、FAIL、ERROR、NOT_RUNとする。Execution Entry、Pass Criteria、Test Data、Preconditions、Cleanup、Retest Scope、Failure Impactは各Entryの契約値として必須であり、Entryを一意に特定できなければならない。

ResultはEvidence Stateと分離する。NOT_RUNはPLANNEDかつDecision NOT_ACCEPTEDだけを許可し、PASSはEXECUTED、有効なRepository相対Evidence、成功したCleanup、同一Release Candidateを要求する。FAIL、ERROR、Evidence欠落、未承認環境、Cleanup未確認、基準識別子不一致はPASSまたはACCEPTEDへ昇格しない。AC-01は01と02の2 Entryを個別に要求し、両方が条件を満たすまでTargetの受入候補にしない。

Evidence Pathが参照するArtifactはSanitized structured Evidenceに限る。Secret、Credential、Token、Raw Log、完全Diff、絶対Path、未加工Sessionを保存せず、送信または共有の直前に内容・metadata・attachmentを検査する。B-04承認済みのProject合計1 GiB、添付25 MiB、構造化Artifact1 MiB、添付Lifecycle、添付AES-256-GCM、RPO最大12時間、直近5成功世代を適用する。外部Backup先はB-07 Revision 3のAmazon S3 Standard東京（`ap-northeast-1`）を使い、Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を必須とする。

このRegistryは、Master TraceabilityのAC行から実行可能なTest Case入口とEvidence記録へ進むための最小の実行台帳である。同じRequirement／ACは複数のTest Case行を持てる。Test Case IDは `TC-12-01-<target>-<連番>` とし、`<target>` は `AC-01`〜`AC-23` または `20-1` とする。

- `Release Candidate` は実行対象の識別子、`Executed At (UTC)` は実行開始または完了を記録するRFC3339 UTC時刻とする。
- `PLANNED` は未実行で、`Release Candidate`、`Executed At (UTC)`、`Evidence Path` を `-` とする。`PARTIAL` は部分実行またはEvidence不足、`EXECUTED` は対象条件を実行しEvidenceを保存した状態である。
- `PARTIAL` と `EXECUTED` は実行時のRelease CandidateとUTC時刻を必須とし、`EXECUTED` のEvidence Pathは実在するRepository相対Pathでなければならない。どの状態でも `ACCEPTED` は `EXECUTED` 以外に設定できず、未実行・部分実行・Evidence不足は `NOT_ACCEPTED` のままにする。

| Test Case ID | Target / Requirement ID | Test / coverage entry | Execution Class | Execution Entry | Pass Criteria | Test Data | Preconditions | Cleanup | Retest Scope | Failure Impact | Result | Release Candidate | Executed At (UTC) | Evidence Path | Evidence State | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-12-01-AC-01-01` | AC-01 / REQ-12-20-01 | `AWOP-12-03` | AUTOMATED | TC-12-01-AC-01-01 registry checker | Canonical IDとMember-only Projectionの公開範囲を検証し未承認公開を拒否 | synthetic project member fixture | compiled checker and synthetic fixture ready | CLEANUP_REQUIRED: fixture prefix and generated report removed | TC-12-01-AC-01-01; AC-01 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-01-02` | AC-01 / REQ-12-20-01 | `AWOP-12-08` | AUTOMATED | TC-12-01-AC-01-02 aggregate report checker | 同一RCの全EntryとEvidence欠落を集約し欠落時は受入不可 | synthetic RC evidence index | compiled checker and source entries available | CLEANUP_REQUIRED: generated report fixture removed | TC-12-01-AC-01-02; AC-01 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-02-01` | AC-02 / REQ-12-20-02 | `AWOP-12-06` | MANUAL | TC-12-01-AC-02-01 manual procedure demo | RequestからDONEまでのVerifier、Evaluator、Remote、連続Demo成功を確認 | synthetic demo project | manual procedure and approved demo environment ready | CLEANUP_REQUIRED: demo fixture and local remote removed | TC-12-01-AC-02-01; AC-02 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-03-01` | AC-03 / REQ-12-20-03 | `AWOP-12-04` | AUTOMATED | TC-12-01-AC-03-01 claim race test | 同時Claimで有効なReservationを一件だけ成立させ敗者理由を確認 | synthetic concurrent claims | compiled test barrier and isolated database ready | CLEANUP_REQUIRED: claim fixture and database rows removed | TC-12-01-AC-03-01; AC-03; AC-07; AC-15 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-04-01` | AC-04 / REQ-12-20-04 | `AWOP-12-04` | AUTOMATED | TC-12-01-AC-04-01 conflict gate test | 仕様競合で後続Taskを停止し理由とHuman Gateを保持 | synthetic specification conflict | compiled checker and conflict fixture ready | CLEANUP_REQUIRED: conflict fixture and gate record removed | TC-12-01-AC-04-01; AC-04; AC-11; AC-22 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-05-01` | AC-05 / REQ-12-20-05 | `AWOP-12-02` | AUTOMATED | TC-12-01-AC-05-01 repository coordination test | 登録済みRepositoryの協調変更と未登録依存の保留を決定的に確認 | synthetic repository graph | compiled test and registered repository fixture ready | CLEANUP_REQUIRED: repository fixture and local remote removed | TC-12-01-AC-05-01; AC-05; AC-09; AC-15 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-06-01` | AC-06 / REQ-12-20-06 | `AWOP-12-03` | AUTOMATED | TC-12-01-AC-06-01 assignment boundary checker | 未割当Taskの受領拒否、Admin／Memberによる明示Assignee、Viewer操作拒否、子Task別Assigneeを検証 | synthetic assignment, role, membership, and task-group fixture | compiled checker and assignment-boundary fixture ready | CLEANUP_REQUIRED: assignment fixture removed | TC-12-01-AC-06-01; AC-06; AC-19 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-07-01` | AC-07 / REQ-12-20-07 | `AWOP-12-05` | AUTOMATED | TC-12-01-AC-07-01 waiting state test | Dependency WAITING中にExecution枠を解放しRunnerとReservationを保持 | synthetic dependency and runner fixture | compiled test and checkpoint fixture ready | CLEANUP_REQUIRED: waiting fixture and reservation removed | TC-12-01-AC-07-01; AC-07; AC-08; AC-18 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-08-01` | AC-08 / REQ-12-20-08 | `AWOP-12-05` | REAL_MACOS | TC-12-01-AC-08-01 macOS runner procedure | Heartbeat、OFFLINE、停止、Checkpoint、同じRunnerの新Executionを確認 | synthetic runner disconnect scenario | approved macOS runner and controlled process group ready | CLEANUP_REQUIRED: process group, worktree, and runner fixture removed | TC-12-01-AC-08-01; AC-07; AC-08; AC-17; AC-18 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-09-01` | AC-09 / REQ-12-20-09 | `AWOP-12-02` | AUTOMATED | TC-12-01-AC-09-01 baseline map test | 合成Repositoryから初期Map、Impact、管理者確認、増分Mapを検証 | synthetic TypeScript repository | compiled test and map fixture ready | CLEANUP_REQUIRED: map fixture and generated graph removed | TC-12-01-AC-09-01; AC-09; AC-12; AC-14 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-10-01` | AC-10 / REQ-12-20-10 | `AWOP-12-07` | AUTOMATED | TC-12-01-AC-10-01 private boundary checker | Private Repository由来の不要な外部送信を拒否し選択Artifactだけを扱う | synthetic private repository fixture | compiled checker and outbound scan fixture ready | CLEANUP_REQUIRED: outbound fixture and selected attachment removed | TC-12-01-AC-10-01; AC-10; AC-21; AC-20.1 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-11-01` | AC-11 / REQ-12-20-11 | `AWOP-12-03` | MANUAL | TC-12-01-AC-11-01 manual gate procedure | Human Gateの停止範囲、理由、選択肢、Evidence、履歴を確認 | synthetic human gate case | manual procedure and reviewer confirmation available | CLEANUP_REQUIRED: gate fixture and review record retained per policy | TC-12-01-AC-11-01; AC-11; AC-16; AC-22 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-12-01` | AC-12 / REQ-12-20-12 | `AWOP-12-06` | AUTOMATED | TC-12-01-AC-12-01 impact approval test | Verified ImpactとMap変更の一致時だけ自動更新し不確実時はApprovalへ送る | synthetic map impact versions | compiled test and approved map fixture ready | CLEANUP_REQUIRED: map versions and approval fixture removed | TC-12-01-AC-12-01; AC-09; AC-12; AC-14 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-13-01` | AC-13 / REQ-12-20-13 | `AWOP-12-06` | MANUAL | TC-12-01-AC-13-01 manual finalizer procedure | Verifier、Evaluator、Snapshot、Operation ID、外部書込禁止を確認 | synthetic finalizer case | manual procedure and reviewer confirmation available | CLEANUP_REQUIRED: finalizer fixture and local snapshot removed | TC-12-01-AC-13-01; AC-13; AC-14; AC-18 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-14-01` | AC-14 / REQ-12-20-14 | `AWOP-12-06` | MANUAL | TC-12-01-AC-14-01 manual remote procedure | Draft PRからREVIEW、Integration Evidence、基準Branch、DONE条件を確認 | synthetic local remote case | manual procedure and approved local remote available | CLEANUP_REQUIRED: local remote and integration fixture removed | TC-12-01-AC-14-01; AC-02; AC-12; AC-13 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-15-01` | AC-15 / REQ-12-20-15 | `AWOP-12-04` | AUTOMATED | TC-12-01-AC-15-01 conflict engine test | 同一入力の決定性とConflict、Explore、Human Gate分岐を検証 | synthetic registered repository set | compiled test and deterministic fixture ready | CLEANUP_REQUIRED: repository set and conflict records removed | TC-12-01-AC-15-01; AC-03; AC-04; AC-05 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-16-01` | AC-16 / REQ-12-20-16 | `AWOP-12-03` | MANUAL | TC-12-01-AC-16-01 manual explore procedure | ExploreのFacts、Hypotheses、Unknowns、Evidenceと次Actionを確認 | synthetic explore task | manual procedure and supervisor reviewer available | CLEANUP_REQUIRED: explore fixture and review record retained per policy | TC-12-01-AC-16-01; AC-11; AC-15; AC-22 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-17-01` | AC-17 / REQ-12-20-17 | `AWOP-12-05` | AUTOMATED | TC-12-01-AC-17-01 restore generation test | Restore Generation更新後に旧Session、Command、Resultを拒否 | synthetic restore generation case | compiled test and restore fixture ready | CLEANUP_REQUIRED: restore fixture and stale records removed | TC-12-01-AC-17-01; AC-08; AC-18; AC-20.1 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-18-01` | AC-18 / REQ-12-20-18 | `AWOP-12-05` | MANUAL | TC-12-01-AC-18-01 manual cancel procedure | CANCELING中のReservation、二択Review、Remote確認後の完了を確認 | synthetic cancellation case | manual procedure and reviewer confirmation available | CLEANUP_REQUIRED: cancellation fixture and local changes removed | TC-12-01-AC-18-01; AC-13; AC-14; AC-18 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-19-01` | AC-19 / REQ-12-20-19 | `AWOP-12-03` | MANUAL | TC-12-01-AC-19-01 manual runner selection | Requesterが選択したRunnerとUnavailable時のWAITINGを確認 | synthetic runner selection case | manual procedure and requester reviewer available | CLEANUP_REQUIRED: runner selection fixture removed | TC-12-01-AC-19-01; AC-02; AC-06 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-20-01` | AC-20 / REQ-12-20-20 | `AWOP-12-02` | MANUAL | TC-12-01-AC-20-01 manual invitation procedure | Invite期限、OAuth、Email Code、Identity、取消を最小Payloadで確認 | synthetic invitation identity case | manual procedure and individually approved mail environment available | CLEANUP_REQUIRED: invitation, code, and identity fixture removed | TC-12-01-AC-20-01; AC-01; AC-20.1 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-21-01` | AC-21 / REQ-12-20-21 | `AWOP-12-07` | REAL_MACOS | TC-12-01-AC-21-01 macOS egress scanner | Secret Scanner、許可先境界、不許可Artifactの隔離を確認 | synthetic egress and scan fixture | approved macOS runner and controlled egress boundary ready | CLEANUP_REQUIRED: scanner fixture and isolated artifact removed | TC-12-01-AC-21-01; AC-10; AC-20.1 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-22-01` | AC-22 / REQ-12-20-22 | `AWOP-12-03` | MANUAL | TC-12-01-AC-22-01 manual gate return procedure | 差し戻し理由、対応Task、Evidence、同じGateへの再提出を確認 | synthetic returned gate case | manual procedure and approver reviewer available | CLEANUP_REQUIRED: gate return fixture and review record retained per policy | TC-12-01-AC-22-01; AC-04; AC-11; AC-16 | TARGET_BLOCKED; DOWNSTREAM_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-AC-23-01` | AC-23 / REQ-12-20-24 | `AWOP-12-04` | AUTOMATED | TC-12-01-AC-23-01 project repository and admission boundary test | Canonical Identityの登録競争・Alias衝突・移動安全Gate・非開示、Forkの同一／別Project独立所属と同一ProjectだけのRepository横断FIFO／Conflict、Project・サービス全体のbounded admission、Safety operation予約、Project公平性を検証 | synthetic multi-project repository and load fixture | compiled control-plane integration test, isolated database, and AWOP-10-08 measurement contract ready | CLEANUP_REQUIRED: repository, queue, claim, lease, reservation, and generated metrics fixtures removed | TC-12-01-AC-23-01; AC-23; AC-05; AC-07; AC-15; AC-20.1 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |
| `TC-12-01-20-1-01` | 20.1 / REQ-12-20-23 | `AWOP-12-05` | MANUAL | TC-12-01-20-1-01 manual safety procedure | 未知Repository、重複Operation、旧Execution、復元、不要送信を横断確認 | synthetic common safety fixture | manual procedure and reviewer confirmation available | CLEANUP_REQUIRED: all synthetic safety fixtures removed | TC-12-01-20-1-01; AC-08; AC-10; AC-17; AC-20.1 | TARGET_BLOCKED; RELEASE_BLOCKED | NOT_RUN | - | - | - | PLANNED | NOT_ACCEPTED |

### AWOP-07-12 P1追補 Traceability（2026-09-17）

| P1 gap | Formal Ticket | 実装境界 | 必須Evidence／Test | Evidence State | Decision |
| --- | --- | --- | --- | --- | --- |
| P1-1 CANCEL決定のdurable Remote Close／DeleteまたはRevert handoff | `AWOP-07-12-R1` | Control Plane persistence／migration／handoff。既存AWOP-05-05、AWOP-05-06、AWOP-05-09、AWOP-09-02のLocal Runner／Finalizer／Transport outbox／operation journalを利用し、Control ServerからGitHubへ直接接続しない | crash／retry／lost notification／Runner offline、同一Operation idempotency、out-of-order。Formal TicketのCoordinator受入記録とPR #56 Head `ce63429`／CI `35443812167` | EXECUTED | ACCEPTED |
| P1-2 server-owned authoritative Remote PR／Branch target binding | `AWOP-07-12-R2` | Task／Snapshot／Finalizer Result／Remote evidenceから確定するControl Plane binding model／migration／repository。caller targetは採用しない | caller target差替え、stale／欠落Evidence、duplicate／retry、cross-task／cross-project mismatch。Formal TicketのCoordinator受入記録とPR #56 Head `ce63429`／CI `35443812167` | EXECUTED | ACCEPTED |
| P1-3 Close確認前のDelete禁止 | `AWOP-07-12-R3` | R1／R2のdurable recordを読むClose／Delete sequencer。Close resultとauthoritative remote observationを確認してからDeleteを発行し、直接Remote接続しない | close-before-delete、crash／retry、lost notification、out-of-order、duplicate、Runner offline。Formal TicketのCoordinator受入記録とPR #56 Head `ce63429`／CI `35443812167` | EXECUTED | ACCEPTED |
| P1-4 Remote Close／Delete確認後だけのatomic terminal | `AWOP-07-12-R4` | Control Planeのserializable terminal transaction／persistence。Task CANCELED、Reservation RELEASED、history／audit／dependent notification、idempotencyを同一transactionで適用 | atomic terminal、partial apply防止、crash／retry／duplicate、cross-task mismatch、Runner offline、通知喪失。専用`awop_test` 1/1 pass・skip 0、PR #56 Head `ce63429`／CI `35443812167` | EXECUTED | ACCEPTED |
| P1-5 統合済みCancelのRevert bindingとpost-Revert Evidence | `AWOP-07-12-R5` | source Task／Snapshot／integrated evidenceのdurable bindingをFinalizer／Transportへhand-off。Direct base-branch revertは禁止 | source／Snapshot binding、Evidence欠落／不一致、direct revert拒否、crash／retry／duplicate、cross-task mismatch。Formal TicketのCoordinator受入記録とPR #56 Head `ce63429`／CI `35443812167` | EXECUTED | ACCEPTED |
| 親AC-18／PR #56受入 | `AWOP-07-12`（`R2 → R1 → (R3 ∥ R5) → R4`） | C0〜C2の純粋契約成果を再利用し、R1〜R5のRuntime差分、Schema／Migration、Runner／Transport連携、Traceabilityを親受入で統合 | 上記5件、専用`awop_test` DB Integration、typecheck、lint、architecture、CI gate、sanitized Evidence。PR #56 Head `ce63429`／CI `35443812167` | EXECUTED | ACCEPTED |

### P0章の実装・検証Coverage

章IDにも実装先と検証先を持たせ、章に含まれる規範記述をAC行だけへ隠さない。ここでも実行前のEvidenceは成功扱いにしない。

| Target / Requirement ID | A/B/C | AWOP implementation | Test / coverage entry | Evidence (planned) | Evidence State | Executed Evidence | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SECTION REQ-01-01 / 文書の位置付け | A-08 | `AWOP-13-08` | `AWOP-12-03` | 要件IDと更新手順のReview結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-01-02 / サービスの目的 | A-08 | `AWOP-01-01`, `AWOP-11-01` | `AWOP-12-02` | 初期Release範囲のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-01-03 / システム境界 | A-02, A-10, A-11 | `AWOP-01-02`, `AWOP-01-03`, `AWOP-01-04` | `AWOP-12-02`, `AWOP-12-05` | Project境界と共通EnvelopeのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-02-04 / Project、ユーザー、権限 | A-01, A-11, A-21, A-25 | `AWOP-02-01`, `AWOP-02-07`, `AWOP-02-09` | `AWOP-12-02`, `AWOP-12-03`, `AWOP-12-04` | Membership、Role、Project Scope、Canonical Repository ownership、登録競争、移動安全条件のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-03-05 / 用語とデータ単位 | A-02, A-20 | `AWOP-03-01`, `AWOP-03-02` | `AWOP-12-03` | Entity分離とSupervisor担当のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-03-06 / RequestとTask Contract | A-16, A-24 | `AWOP-03-04`, `AWOP-03-05`, `AWOP-03-08` | `AWOP-12-03` | Contract承認、再承認、Gate分離のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-04-07 / 開発Workflow | A-04, A-06, A-17 | `AWOP-04-01`, `AWOP-04-02`, `AWOP-04-03`, `AWOP-04-04`, `AWOP-04-11` | `AWOP-12-04`, `AWOP-12-05`, `AWOP-12-06` | Workflow状態とFinalizer連鎖のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-05-08 / Local Runner | A-09, A-10, A-12 | `AWOP-05-06`, `AWOP-05-07`, `AWOP-05-08`, `AWOP-05-09`, `AWOP-05-10` | `AWOP-12-05`, `AWOP-12-07` | Runner停止、再送、隔離、外部通信境界、B-06配布・署名・notarization・User scope lifecycleのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-06-09 / Task受領とTask Group | A-02, A-20, A-25, B-09 | `AWOP-06-01`, `AWOP-06-02`, `AWOP-06-06`, `AWOP-06-07`, `AWOP-06-09` | `AWOP-12-04`, `AWOP-12-05` | Claim、Lease、Task Group、Project・サービス全体Admission、Safety operation予約、Project公平性のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-07-10 / 競合判定と排他制御 | A-04, A-15, A-25 | `AWOP-07-01`, `AWOP-07-02`, `AWOP-07-04`, `AWOP-07-06`, `AWOP-06-09` | `AWOP-12-04` | Project-local Conflict／FIFOとProject公平SchedulerのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-07-11 / 実行中の範囲変更とTask分割 | A-13, A-19, A-24 | `AWOP-07-09`, `AWOP-07-10`, `AWOP-07-11`, `AWOP-07-12` | `AWOP-12-05`, `AWOP-12-06` | Cancel、Revert、差し戻しTaskのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-07-12 / BLOCKEDとHuman Gate | A-24 | `AWOP-07-07`, `AWOP-07-08` | `AWOP-12-03` | Gate履歴、WAITING、再提出のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-08-13 / Repository Map、Code Graph、Impact Map | A-03, A-06, A-15 | `AWOP-08-01`, `AWOP-08-02`, `AWOP-08-03`, `AWOP-08-04`, `AWOP-08-05`, `AWOP-08-06`, `AWOP-08-07` | `AWOP-12-02`, `AWOP-12-03`, `AWOP-12-06` | Map Version、Impact、解析送信境界のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-09-14 / Dashboardと操作画面 | A-06, A-19, A-23 | `AWOP-09-03`, `AWOP-09-04`, `AWOP-09-05` | `AWOP-12-03`, `AWOP-12-06` | 操作画面、Cancel Review、統合確認のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-09-15 / 内部APIと外部連携 | A-10, A-20, A-22 | `AWOP-09-01`, `AWOP-09-02`, `AWOP-09-06`, `AWOP-09-07` | `AWOP-12-02`, `AWOP-12-07` | API、耐久Command、Mail、Provider境界のTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-09-16 / Artifact、State、監査 | A-05, A-11, A-22 | `AWOP-09-08`, `AWOP-09-09`, `AWOP-09-10` | `AWOP-12-07` | Artifact検査、隔離、共有AuditのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-10-17 / デプロイ構成 | A-18, B-07 | `AWOP-10-01`, `AWOP-10-02`, `AWOP-10-03`, `AWOP-10-03-C0`, `AWOP-10-03-C1`, `AWOP-10-06`, `AWOP-13-18`, `AWOP-13-22` | `AWOP-12-07` | KAGOYA初期構成、国内Data配置、Porkbun Domain、Amazon S3 Standard東京のVPS外Backup、Backupの非公開・保存時暗号化・TLS、移行・解約条件、契約・Resource作成の個別承認を含むDeploy、Migration、Backup、RollbackのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-10-18 / 非機能要件 | A-07, A-18, A-25, B-07, B-09 | `AWOP-02-09`, `AWOP-06-09`, `AWOP-10-04`, `AWOP-10-05`, `AWOP-10-07`, `AWOP-10-08`, `AWOP-10-08-C0`, `AWOP-10-08-C1`, `AWOP-10-09`, `AWOP-10-10`, `AWOP-10-11`, `AWOP-13-18`, `AWOP-13-22` | `AWOP-12-05`, `AWOP-12-07` | KAGOYA 2 GB容量試験と4 GB再検証、Project・サービス全体Admission、Safety operation予約、Project公平性、Canonical ownership、国内Data配置、Amazon S3 Standard東京の外部Backup境界、Restore、容量、監視、StagingのTest結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-11-19 / ハッカソン向け公開ベータ | A-07, A-08, B-07 | `AWOP-11-01`, `AWOP-11-03`, `AWOP-11-05`, `AWOP-11-06`, `AWOP-13-18`, `AWOP-13-22` | `AWOP-12-08` | B-07承認値の構成・価格・Domain登録可否・Amazon S3 Standard東京のBackup条件と、契約・Resource作成・Data Uploadの個別承認を含むRelease Readiness、Runbook、Demo結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-12-20 / 受け入れシナリオ | A-08, A-25, B-09 | `AWOP-12-01`, `AWOP-12-03`, `AWOP-12-08`, `AWOP-13-20` | `AWOP-12-03`, `AWOP-12-04`, `AWOP-12-08` | AC-23を含むAC Registry、実行結果、容量・Fairness Evidence、欠落Report | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-13-21 / 決定時期別の整理 | A-01, A-02, A-03, A-04, A-05, A-06, A-07, A-08, A-25, B-07, B-09 | `AWOP-13-01`, `AWOP-13-03`, `AWOP-13-06`, `AWOP-13-07`, `AWOP-13-18`, `AWOP-13-22`, `AWOP-13-20` | `AWOP-12-03`, `AWOP-12-08` | A-25、B-07、B-09を含むA/B/C決定と反映先のReview結果 | PLANNED | - | NOT_ACCEPTED |
| SECTION REQ-13-22 / レビュー後の実装前確認 | A-07, A-08, A-25, B-01, B-02, B-03, B-04, B-05, B-06, B-07, B-08, B-09, C-01, C-02, C-03, C-04, C-05, C-06, C-07, C-08 | `AWOP-13-02`, `AWOP-13-04`, `AWOP-13-05`, `AWOP-13-08`, `AWOP-13-18`, `AWOP-13-22`, `AWOP-13-20` | `AWOP-12-03`, `AWOP-12-04`, `AWOP-12-05` | A-25、B-07／B-09 Decision Gate、Hash、承認履歴、Traceability、技術検証のReview結果 | PLANNED | - | NOT_ACCEPTED |

### Evidence更新手順

1. `AWOP-12-03` のTest Registryへ、ACごとのTest Case ID、実行コマンド、対象Commit、結果、保存先を登録する。
2. 実行結果が対象ACの全条件を覆う場合だけ `Executed Evidence` にRepository相対Pathを記録し、`Evidence State` を `EXECUTED` へ更新する。部分結果は `PARTIAL` とし、ACの成功判定には使わない。
3. 失敗、未実装、未実行、Evidence欠落は `NOT_ACCEPTED` のまま残し、原因と次のActionを `AWOP-12-08` の集約Reportへ反映する。

## AWOP依存の正規化

依存欄の `AWOP-XX` は単一Ticketを指さない領域参照であるため、Checkerでは `AREA-XX` ノードへ正規化する。`AREA-XX` はその領域の全Canonical Ticketへ展開してから、存在しない参照、重複ID、循環を検査する。単一Ticketは完全な `AWOP-XX-YY`（および子Suffix）で記録する。

| Source reference | Normalized node | Rule |
| --- | --- | --- |
| AWOP-01 | AREA-01 | 領域01のCanonical Ticket集合 |
| AWOP-02 | AREA-02 | 領域02のCanonical Ticket集合 |
| AWOP-03 | AREA-03 | 領域03のCanonical Ticket集合 |
| AWOP-04 | AREA-04 | 領域04のCanonical Ticket集合 |
| AWOP-05 | AREA-05 | 領域05のCanonical Ticket集合 |
| AWOP-06 | AREA-06 | 領域06のCanonical Ticket集合 |
| AWOP-07 | AREA-07 | 領域07のCanonical Ticket集合 |
| AWOP-08 | AREA-08 | 領域08のCanonical Ticket集合 |
| AWOP-09 | AREA-09 | 領域09のCanonical Ticket集合 |
| AWOP-10 | AREA-10 | 領域10のCanonical Ticket集合 |
| AWOP-11 | AREA-11 | 領域11のCanonical Ticket集合 |
| AWOP-12 | AREA-12 | 領域12のCanonical Ticket集合 |
| AWOP-13 | AREA-13 | 領域13のCanonical Ticket集合 |

## P0工数の正規化

`implementation-plan.md` 4.2の標準工数・責務境界を前提に、Checkerが現行の正式Ticketから再集計する。P0の生集計は1089人日、親子重複を除いた正規化値は1007人日、標準950人日との差分は+57人日である。P1の8チケット20人日はP0集計へ含めず、別のRelease／品質計画で扱う。既存BaselineのP1集計差異と親子見積もり不一致は、P0正規化へ含めない。

| IP | 標準工数 | P0生集計 | 親子重複除外 | P0正規化 | 差分 |
| --- | ---: | ---: | ---: | ---: | ---: |
| IP-01 | 35 | 62 | 5 | 57 | +22 |
| IP-02 | 60 | 109 | 41 | 68 | +8 |
| IP-03 | 45 | 45 | 0 | 45 | 0 |
| IP-04 | 160 | 160 | 0 | 160 | 0 |
| IP-05 | 130 | 175 | 26 | 149 | +19 |
| IP-06 | 45 | 45 | 0 | 45 | 0 |
| IP-07 | 125 | 125 | 0 | 125 | 0 |
| IP-08 | 80 | 90 | 10 | 80 | 0 |
| IP-09 | 115 | 115 | 0 | 115 | 0 |
| IP-10 | 75 | 83 | 0 | 83 | +8 |
| IP-11 | 25 | 25 | 0 | 25 | 0 |
| IP-12 | 25 | 25 | 0 | 25 | 0 |
| IP-13 | 30 | 30 | 0 | 30 | 0 |
| **合計** | **950** | **1089** | **82** | **1007** | **+57** |

| Parent excluded | Excluded days | Replacement children | Reason |
| --- | ---: | --- | --- |
| `AWOP-01-06` | 5 | `AWOP-01-06-D0`, `AWOP-01-06-D1`, `AWOP-01-06-PROP` | 未実施ACを子Ticketへ移管 |
| `AWOP-02-01` | 10 | `AWOP-02-01-D0`, `AWOP-02-01-D1`, `AWOP-02-01-D2`, `AWOP-02-01-D3` | OAuth／Application Session親Ticketを4子へ分割 |
| `AWOP-02-02` | 8 | `AWOP-02-02-D0`, `AWOP-02-02-D1`, `AWOP-02-02-D2`, `AWOP-02-02-D3` | Project／Membership親Ticketを4子へ分割 |
| `AWOP-02-03` | 7 | `AWOP-02-03-D0`, `AWOP-02-03-D1`, `AWOP-02-03-D2`, `AWOP-02-03-D3` | Role／操作権限親Ticketを4子へ分割 |
| `AWOP-02-05` | 10 | `AWOP-02-05-D0`, `AWOP-02-05-D1`, `AWOP-02-05-D2`, `AWOP-02-05-D3` | Invite lifecycle親Ticketを4子へ分割 |
| `AWOP-02-06` | 6 | `AWOP-02-06-D0`, `AWOP-02-06-D1`, `AWOP-02-06-D2` | 確認Code親Ticketを3子へ分割 |
| `AWOP-02-07` | 7 | `AWOP-02-07-D0`, `AWOP-02-07-D1`, `AWOP-02-07-D2`, `AWOP-02-07-D3` | Project Scope認可親Ticketを4子へ分割 |
| `AWOP-05-01` | 16 | `AWOP-05-01-P1`〜`P5` | Spike本体を子Ticketへ分割 |
| `AWOP-05-02` | 12 | `AWOP-05-02-C0`, `AWOP-05-02-C1`, `AWOP-05-02-C2` | Runner CLI／Pairing親Ticketを3子へ分割 |
| `AWOP-05-03` | 10 | `AWOP-05-03-D0`, `AWOP-05-03-D1`, `AWOP-05-03-D2`, `AWOP-05-03-D3` | Keychain／Credential lifecycle親Ticketを4子へ分割 |
| `AWOP-08-01` | 10 | `AWOP-08-01-C0`, `AWOP-08-01-C1`, `AWOP-08-01-C2` | Map Schema親Ticketを3子へ分割 |

各除外は、現行Ticketの親見積もりと親Ticketの正式な分割表から導出した子Ticketの合計が一致する場合だけ適用する。表で`P0工数対象外`と明記されたWave品質レビュー追補は置換集合へ含めず、親表にない補足Evidence／品質Ticketも推測で除外しない。`AWOP-05-01-P2-E1`〜`E3` と `AWOP-05-01-R1` は受入Evidence支援の追加工数であり、上記の除外対象ではない。正規化値は承認済み見積もりではなく、B-01、B-03〜B-08、実測、AC実行結果の反映前の監査値である。B-03とB-04の承認済み値は、該当ACのEvidence取得時に同じ正規化値で照合する。
