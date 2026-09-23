# AWOP-09-05: Map、Artifact、Evidence画面

- 状態：DONE
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-09、AC-10、AC-12、AC-14
- 依存：AWOP-04-11、AWOP-08、AWOP-09-08

## 目的

Map、Artifact、Validation、Integration EvidenceをTaskから追跡し、必要な例外判断を行えるようにする。

## 対象

- [x] Baseline Map初期解析、Draft、Version、更新状態を表示する
- [x] Artifact、Evidence、Validationと作成元を表示する
- [x] Integration ConfirmationとMap Change Approvalを別操作として実装する

## 対象外

- Map生成、競合判定、DONE判定
- 完全DiffとRaw Logの自動表示

## 受け入れ条件

- [x] Map初期解析の対象、Runner、AI利用を実行前に表示する
- [x] EvidenceなしでRemote統合済みにできない
- [x] Mapの不一致時だけMap Change Approvalを表示する

## 検証

- [x] Map状態別Component Test
- [x] Integration ConfirmationとMap Change Approvalの結合Test
- [x] Artifact閲覧権限の否定Test

## 実装メモ

初期リリースではMapの編集体験を必要な項目に限定し、汎用Graph Editorを作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-05-C0](./AWOP-09-05-C0-map-artifact-evidence-read-ui.md) | 4 | 親の先行依存 | DONE |
| [AWOP-09-05-C1](./AWOP-09-05-C1-integration-confirmation-ui.md) | 4 | C0、AWOP-04-11 | DONE |
| [AWOP-09-05-C2](./AWOP-09-05-C2-map-change-approval-ui.md) | 4 | C0、AWOP-08-09 | DONE |
| [AWOP-09-05-C2-I1](./AWOP-09-05-C2-I1-dashboard-map-change-approval-read-projection.md) | 4 | C0-I1、C0、C1、C1-I1〜I3、AWOP-08-09、AWOP-04-11 | DONE |
| [AWOP-09-05-R1](./AWOP-09-05-R1-pr62-control-plane-build-imports.md) | 1 | 親PR #62 CI失敗 | DONE |

合計12人日。ConfirmationとMap Approvalを別操作として実装する。

## Coordinator進捗記録（2026-09-21）

- C0のattempt-01はWebの実差分、Acceptance Criteria、focused Test、Typecheck、Lint、Build、`git diff --check`を確認して回収した。Map／Artifact／Validationの部分成果は保持するが、現行Control Plane Read ModelにMap初期解析／Draft／Versionと一般Evidenceの入力がなく、C0のWrite Scope外であるため`partial`／`IN_PROGRESS`とする。
- C1とC2はC0の完了が開始依存であり、AWOP-04-11／AWOP-08-09との依存確認およびWrite Scope確認も残っている。C0を`DONE`へ受入するまで`READY`化・Dispatchしない。
- 親のAC（実行前Map表示、Evidence必須のRemote統合、Map不一致時だけのApproval）は未充足である。必要なControl Plane Read Modelは別途正式なScopeで提供した後にC0を再検証し、C1／C2を順に進める。親は`IN_PROGRESS`を維持し、親の`_accept`／`_block`は実行しない。

## Coordinator継続記録（2026-09-21、Control Plane追補）

- C0のControl Plane Read Model不足を、Web TicketのWrite Scopeへ拡張せず、[AWOP-09-05-C0-I1](./AWOP-09-05-C0-I1-dashboard-map-evidence-read-projection.md)として正式に切り出した。依存4件はすべて`DONE`で、既存Dashboard GETのRead-only projectionへMap／Artifact／Evidenceを接続する。
- I1を受入するまでC0の再受入、C1／C2の`READY`化・Dispatch、親Acceptanceは行わない。C0→C1／C2→親の依存順を維持し、親は`IN_PROGRESS`を維持する。

## Coordinator Dispatch記録（2026-09-21）

- `AWOP-09-05-C0-I1`は依存4件と変更境界を確認して`READY`へ昇格し、`none`／`control-plane`でworker-1のattempt-01へDispatchした。I1の実差分、専用DB Evidence、対象Validationを回収するまでC0の再Dispatch、C1／C2の開始、親Acceptanceは保留する。

## Coordinator継続記録（2026-09-21、C0受入後）

- C0-I1のDashboard Map／Evidence Read projectionと、C0のMap／Artifact／Validation表示をそれぞれ`DONE`へ受入した。C0 attempt-02のfocused Render 8/8、Parser 2/2、Typecheck、対象Lint、Build、`git diff --check`を確認済みである。
- AWOP-04-11とAWOP-08-09の親および分割Ticketがすべて`DONE`であることを確認した。C1とC2のWrite Scope、親AC、依存を確認し、両Ticketを`READY`へ昇格した。
- C1とC2は同一Web DashboardのSource／Test境界を共有するため、差分競合を避けて順次Dispatchする。C1／C2の受入と親ACの結合確認が完了するまで、親は`IN_PROGRESS`を維持する。

## Coordinator継続記録（2026-09-21、C1 partial回収）

- C1 attempt-01を`REVIEW / partial`として回収した。UI側の候補／Evidence選択、Evidence必須、stale Snapshot／Remote Commit拒否、Map Change Approval分離の検証は成功したが、production Dashboard Read projectionとConfirmation Write Routeが未接続である。
- C1の未充足境界をWeb側へ無理に拡張せず、[AWOP-09-05-C1-I1](./AWOP-09-05-C1-I1-dashboard-integration-confirmation-contract.md)をControl Plane専用追補として起票した。`_request-changes AWOP-09-05-C1`でpartial attemptを閉じ、C1は`IN_PROGRESS`、C2は`READY`のまま保持する。

## Coordinator継続記録（2026-09-21、production Writer追補）

- C1-I1のRead／Route契約を回収したが、production compositionに安全なlifecycle Writerがないため`partial`で受入保留とした。この不足を解消する[AWOP-09-05-C1-I2](./AWOP-09-05-C1-I2-integration-confirmation-lifecycle-writer.md)を正式Ticketとして起票し、依存・Write Scope・専用DB／Concurrency検証を確認して`READY`化、`none`／`control-plane`でDispatchした。
- I2 attempt-01で既存Task lifecycleのIMPLEMENT Fact-update Port不足が確定したため、[AWOP-09-05-C1-I3](./AWOP-09-05-C1-I3-implementation-fact-lifecycle-port.md)を追加した。I3→I2再Dispatch→I1再検証→C1のproduction Web接続→C2の順で受入する。共有Web差分の競合を避け、親は`IN_PROGRESS`を維持する。

## Coordinator継続記録（2026-09-22、C2 attempt-01回収）

- C1とC1-I1〜I3は`DONE`へ受入済みである。C2 attempt-01はWeb側の局所成果とValidationを確認したが、production Dashboard ReadのMap Change Approval projectionが不足しているため`partial`で回収し、C2は`IN_PROGRESS`を維持する。
- C2のWeb Write ScopeへControl Plane実装を混ぜず、既存Map Change Approval／Human Gate／EvidenceのRead-only projectionを所有する[AWOP-09-05-C2-I1](./AWOP-09-05-C2-I1-dashboard-map-change-approval-read-projection.md)を起票した。C0-I1、C0、C1、AWOP-08-09、AWOP-04-11の完了と変更境界を確認し、`READY`にした。
- C2-I1受入後にC2を`none`／`web`で再Dispatchし、production Response接続、Map不一致時だけの表示、Human Gate Version／承認者／選択肢、親ACの結合検証を行う。追補とC2の受入が終わるまで親は`IN_PROGRESS`を維持する。

## Coordinator Dispatch記録（2026-09-21、I3）

- I2 partial Attemptを変更要求へ戻してScope予約を解放し、I3のWrite Scopeから`task-state-repository.ts`を除外してAWOP-10-04-C1との競合を解消した。I3は`READY`化後、`none`／`control-plane`でDispatch済みである。
- I3のFact-update／lifecycle Portを受入するまでI2再Dispatch、C1／C2、親Acceptanceは保留する。

## Coordinator親受入記録（2026-09-22）

- `AWOP-09-05-C0`、`AWOP-09-05-C0-I1`、`AWOP-09-05-C1`、`AWOP-09-05-C1-I1`〜`I3`、`AWOP-09-05-C2-I1`、`AWOP-09-05-C2`をすべて`DONE`へ受け入れた。依存の`AWOP-04-11`、`AWOP-08-09`、`AWOP-09-08`も完了済みで、親の分割表と依存順を突合した。
- C0でBaseline Map／Artifact／Evidence／ValidationのRead表示と閲覧権限境界、C1でEvidence必須のIntegration Confirmationとstale／越境拒否、C2-I1でserver-owned Map Change Approval Read projection、C2でproduction Dashboard Response接続と既存Human Gate経路へのAPPROVE／REJECT／RETURN接続を確認した。ConfirmationとApprovalは別操作として維持され、汎用Graph Editor、Raw proposal／Log、秘密情報、任意Remote操作は追加されていない。
- 現行Web Snapshotのrender-runtime TypeScript生成後、Dashboardの結合focused suite 27件が`27 passed / 0 failed / 0 skipped`で、Map表示、Artifact閲覧権限、Integration Confirmation、Map Change Approvalの表示／非表示／否定系／分離を確認した。C2のTypecheck、対象Lint、Build、`git diff --check`も成功し、C2-I1の専用`awop_test` Integrationは`1 passed / 0 skipped / 0 failed`でRead-only不変性とProject／Task束縛を確認済みである。全体`npm test`の既存NodeNext／protocol-resolution compile issueは子Ticketの受入記録どおり、今回の親固有focused／Build／DB Gateには影響しない。
- 親のAC-09／AC-10／AC-12／AC-14、変更境界、必要Validation Evidenceが揃ったため、`_accept AWOP-09-05`を実行して親を`DONE`へ遷移する。
- Control Plane PR #62のNext Buildで既存相対`.js` importの解決失敗を検出したため、親を`IN_PROGRESS`へ戻した。R1は4 attemptをpartial回収し、設定のalias追加をPR #62へ反映した。required CI全Jobの成功は未確認であり、R1受入後に親を再判定する。
- I3 attempt-01は専用`awop_test` 3件がskipされたためpartial回収し、稼働中のlocal PostgreSQLへ`local-test-db`環境を注入してattempt-02へ再Dispatchした。DB Gateをskipなしで確認するまで後続を保留する。
- I3 attempt-02はWorker Hostの環境ProfileでblockedとなったためTicketをBLOCKEDへ変更せず、Coordinatorが専用DBへ到達できる状態で発見したfixture cleanup不備を修正するattempt-03を`none`／`control-plane`でDispatchした。

## Coordinator再受入記録（2026-09-23）

- PR #62は最終Head `757c820fb78a1b155ae05f53c89ac06b7967fa5d`でmerge済み。同HeadのSelf-hosted CI run `35844382969`では`check`（Regular checks／Next Buildを含む）と`Critical database gates`が成功し、Critical DB Testは22 passed／0 failed／0 skippedだった。旧Foundation／Workflow／Product matrixはskipとして区別した。
- R1の`next.config.ts`相対`.js` import解決を最終差分で確認し、Worker attempt-05を回収して`DONE`へ受け入れた。既受入のC0／C1／C2と各Control Plane追補はすべて`DONE`、上記親ACと結合Validationは引き続き有効である。親を`_accept AWOP-09-05`で`DONE`へ再受入した。
