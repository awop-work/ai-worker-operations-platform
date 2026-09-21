# AWOP-09-05-C0: Map・Artifact・Validation表示

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-09、AC-10、AC-12、AC-14
- 親チケット：AWOP-09-05
- 依存：AWOP-04-11、AWOP-08、AWOP-09-08

## Write Scope

- `src/app/project-dashboard/`（Map初期解析／Draft／Version、Artifact、Evidence、ValidationのRead表示と権限境界）
- `tests/project-dashboard/`（本Ticketの表示、Parser、Artifact権限のComponent／Render Test）

Control Plane API／Domain／認証・認可、Protocol、Runner、既存の別画面、`src/browser/api-client.ts`、Package、共有設定、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存Read APIの入力が不足する場合は新しいEndpointや権限判定を追加せず、partial Reportで不足境界を返す。完全Diff／Raw Logの自動表示やArtifact本文の無制限取得は実装しない。

## 目的

TaskからBaseline Map、Artifact、Validation、Integration Evidenceと作成元を追跡できる表示を提供する。

## 対象

- [x] 初期解析、Draft、Version、更新状態を表示する
- [x] Artifact、Evidence、Validationと作成元を表示する
- [x] Artifact閲覧権限を適用する

## 受け入れ条件

- [x] Map初期解析の対象、Runner、AI利用を実行前に表示する
- [x] 権限外Artifactを表示しない
- [x] 完全Diff／Raw Logを自動表示しない

## 検証

- [x] Map状態／Artifact権限Component Test

## Coordinator回収記録（2026-09-21、attempt-01）

- Runtime Rootの`worker-1` ReportとWeb実行worktreeの差分を確認し、`_collect AWOP-09-05-C0`を実行した。結果は`REVIEW / partial`で、変更は本Ticketの7 Path内に限定されている。
- Map初期解析／Baseline／Draft／Version、Artifact閲覧可否、Evidence、Validationの後方互換ParserとRead UI、8/8のfocused render Test、Typecheck、render用TypeScript検査、対象Lint（既存warning 4件）、Build、`git diff --check`を確認した。全体`npm run test`は既存のtest-tsconfig alias／module-resolution Errorで未完了である。
- 現行Control Plane Read ModelにはMap初期解析／Draft／Versionと一般Evidenceの入力がなく、TicketのWrite Scope外であるためWorkerはEndpoint／Control Plane変更を追加していない。部分成果は保持し、Ticketは`IN_PROGRESS`とする。既存Read Modelの必要項目を正式なControl Plane Scopeで提供した後、同じWeb差分のfocused Testと未充足Acceptance Criteriaを再確認する。`_accept`／`_block`は実行しない。

## Coordinator追補依存（2026-09-21）

- 上記の不足をWeb Scopeへ混在させず、Control Plane専用の正式Ticket [AWOP-09-05-C0-I1](./AWOP-09-05-C0-I1-dashboard-map-evidence-read-projection.md)を起票した。既存のAWOP-04-11、AWOP-08-04、AWOP-09-03-C0-I1、AWOP-09-08を依存としてRead-only projection／serializerを担当させる。
- I1受入後に本Ticketの同じWeb差分を再Dispatchし、Map／Artifact／EvidenceのLive API、未充足AC、focused Testを同一Snapshotで再確認する。C0はI1の受入まで`IN_PROGRESS`を維持する。

## Coordinator継続記録（2026-09-21、I1受入後）

- AWOP-09-05-C0-I1を`DONE`へ受入した。Control PlaneのDashboard Read projection／serializer、Map／Artifact／EvidenceのProject／Task Scope、専用`awop_test` Integration 1/1 passを確認済みである。
- C0 attempt-01で未充足だったLive Read API入力が解消したため、既存Web差分の変更は保持したまま、同一Snapshotでfocused UI／Parser Test、Typecheck、Lint、Build、`git diff --check`を再確認する。C0の再受入まで`IN_PROGRESS`を維持し、C1／C2は開始しない。

## Coordinator受入記録（2026-09-21、attempt-02）

- I1受入後のC0 attempt-02 `completed` Reportを確認し、`_collect AWOP-09-05-C0`で`REVIEW / completed`として回収した。変更はWebの7 Pathに限定され、Ticket Write Scope外のControl Plane／API／認証・認可変更はない。
- focused dashboard render 8/8、Parser 2/2、Web Typecheck、対象Lint、Build、`git diff --check`を確認した。既存Lint warning 4件以外のC0固有Failureはなく、Artifact閲覧不可の除外、完全Diff／Raw Log／Artifact本文／Command出力の非表示を確認した。
- AWOP-09-05-C0-I1のDONE済みRead projectionにより、Map初期解析／Baseline／Draft／Evidenceの入力境界が成立した。C0のAC-09／AC-10／AC-12／AC-14を満たすためC0を`DONE`へ受入し、後続C1／C2の準備へ進む。
