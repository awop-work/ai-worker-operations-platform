# AWOP-09-04: Request、Approval、Gate、設定画面

- 状態：DONE
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、`requirements/13-decisions.md` B-05、B-06
- 対応AC：AC-01、AC-06、AC-11、AC-13、AC-17、AC-19、AC-20、AC-22、20.1共通安全確認
- 依存：AWOP-02、AWOP-03、AWOP-07、AWOP-09-01

## 目的

Request作成、承認、Human Gate対応、RunnerとProject設定を権限に沿って操作できるようにする。

## 対象

- [x] Request Chat、Task Contract確認、Approvalを実装する
- [x] Human Gate Inbox、差し戻し、再提出、再エスカレーションを実装する
- [x] Runner、Role、Repository、Provider設定を接続する
- [x] B-06のRunner設定・CLI利用手順ページを正式配布入口として表示し、Version、対応環境、checksum、署名・notarization確認、install・更新・uninstall手順を一意に案内する

## 対象外

- Chat、Approval、GateのDomain状態遷移
- Project AdminによるGate担当者の強制変更

## 受け入れ条件

- [x] 承認前RequestをRequester以外に表示しない
- [x] Gateの現在承認者、判断材料、選択肢、履歴を表示する
- [x] 権限と状態に合わない操作を送信前とServer側の両方で拒否する
- [x] Runner設定画面からB-06の正式配布入口、対応環境、検証方法、User scope lifecycleを一意にたどれる

## 検証

- [x] Role別UI Test
- [x] 承認、差し戻し、再提出の画面結合Test
- [x] 非公開Requestと招待前Projectの不可視性Test

## 実装メモ

共通Form抽象化は、現在の二画面以上で同じ入力規則を共有する場合だけ導入する。

## B-01反映

- B-01 Revision 1は`APPROVED`。Service表示名は`AWOP`、正式展開名は`AI Worker Operations Platform`とする。
- Landing、Login、認証後の画面は`https://awop.app/`の同一Origin配下のRouteで提供し、別Application subdomainを設けない。
- 承認Evidenceは`implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md`と`implementation-tasks/13-decisions/open-decisions.md`のB-01承認履歴を参照する。

## B-06 Revision 1反映

- Runner設定・CLI利用手順ページは`awop.app`と同一Originの正式な配布入口とし、現行Version、Apple Silicon／macOS 26.x対応、Version付きZIP、固定VersionのNode.js 24 runtime、SHA-256 checksum、Developer ID署名、Apple notarization確認、Download Linkを表示する。
- User scopeのinstall・手動更新・uninstallを案内し、Version付きDirectoryへの展開、current Versionの原子的切替、User LaunchAgent、Terminal Pairing、失敗時の旧Version・旧state保持を一意にたどれるようにする。
- 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗は成功表示せず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`へ留める。Private KeyやCredential、Local Path、Repositoryの削除対象外情報は画面へ出さない。

## B-05 Revision 1反映

- Project設定画面では自動Commit、自動Push、Draft PR自動作成を三つの独立したON／OFFとして扱う。通常Projectの初期値は三つともOFF、Demo Projectは三つともONと表示する。
- OFFでも操作を禁止せず、Task AssigneeがWebから自動実行と同じFinalizerを手動実行できることを示す。Snapshot照合、Operation ID、再送、Audit、安全停止は自動／手動で共通とする。
- 通常Projectで明示設定される前は自動Git書込みを開始せず、Commit完了後だけPush、Push完了後だけDraft PRを有効にする。後段だけをONにしても前段未完了を自動補完または迂回しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-04-C0](./AWOP-09-04-C0-request-contract-approval-ui.md) | 4 | AWOP-03、AWOP-09-01 | DONE |
| [AWOP-09-04-C0-I1](./AWOP-09-04-C0-I1-requester-contract-version-read-projection.md) | 2 | C0 | DONE |
| [AWOP-09-04-C1](./AWOP-09-04-C1-human-gate-ui.md) | 4 | AWOP-07、AWOP-09-01 | DONE |
| [AWOP-09-04-C1-I1](./AWOP-09-04-C1-I1-human-gate-browser-api.md) | 5 | C1、AWOP-07-07、AWOP-09-01 | DONE |
| [AWOP-09-04-C1-I2](./AWOP-09-04-C1-I2-human-gate-browser-composition.md) | 2 | C1-I1、C2-I1、AWOP-09-03-C0-I1 | DONE |
| [AWOP-09-04-C1-I3](./AWOP-09-04-C1-I3-human-gate-webpack-module-resolution.md) | 1 | C1-I1、C1-I2 | DONE |
| [AWOP-09-04-C1-I4](./AWOP-09-04-C1-I4-human-gate-browser-actor-context.md) | 2 | C1-I1、C1-I2 | DONE |
| [AWOP-09-04-C1-I5](./AWOP-09-04-C1-I5-human-gate-authenticated-action-wiring.md) | 2 | C1-I3、C1-I4 | DONE |
| [AWOP-09-04-C1-I6](./AWOP-09-04-C1-I6-web-ci-webpack-build.md) | 1 | C1-I3、C1-I5、Web親Head | DONE |
| [AWOP-09-04-C1-I7](./AWOP-09-04-C1-I7-control-plane-build-module-resolution.md) | 1 | C1-I4、C2-I1、Control Plane親Head | DONE |
| [AWOP-09-04-C2](./AWOP-09-04-C2-project-runner-settings-ui.md) | 4 | AWOP-02、AWOP-09-01 | DONE |
| [AWOP-09-04-C2-I1](./AWOP-09-04-C2-I1-project-runner-settings-read-api.md) | 5 | C2、AWOP-02、AWOP-09-01 | DONE |

合計12人日。C0／C1／C2は共有UI規則を再利用するが、Domain状態機械を画面へ複製しない。

## Coordinator最終受入（2026-09-20）

- 全子TicketとIntegration Follow-upの実差分、Write Scope、Acceptance Criteria、局所Validationを確認し、すべて`DONE`へ受入した。
- Web PR #5はAWOP-09-03のmerge差分をrevertして09-04単独Treeへ戻し、最終Head `9e789b2`でWeb CI、Lint、Typecheck、Test、webpack Buildを成功した。09-04固有のHuman Gate／Project settings／Runner settings Testは同一Treeで19/19成功した。
- Control Plane PR #45は最終Head `f7ee123`でControl Plane CI、標準検査、必須DB Integration Gateを成功した。子Ticket固有の認可、Project Scope、fail-closed、DB Integration Evidenceにskipはない。
- 統合Snapshotの構造レビューで、Request／Human Gate／Project settingsのRoute、Browser adapter、Read repository、Compositionの責務と信頼境界を確認した。親ACに不要な抽象化、Feature Flag、依存、別親Ticketの実差分は残っておらず、追加Follow-upは不要と判断した。

## Coordinator開始記録（2026-09-15）

- `AWOP-03`の正式Ticket群と`AWOP-09-01`が`DONE`であることを確認した。
- C0を`READY`化し、`none`／`web`でWorker-2へDispatchした。`AWOP-08-09-C0`のControl Plane作業とはRepositoryが分離されている。
- C0はRequest／Contract／Approval画面と既存Browser API Clientの接続、ACを保証する最小Testだけを対象とし、Control Plane／Protocol、Domain状態遷移、不要なSnapshot／E2E／全体回帰Testは対象外とした。

## C0 Integration Follow-up（2026-09-15）

- C0のWeb実装を受入確認した結果、既存Control PlaneのRequest詳細GETに承認前Contract VersionのRequester向け投影がなく、C0のContract確認ACを完了できないことを確認した。
- [AWOP-09-04-C0-I1](./AWOP-09-04-C0-I1-requester-contract-version-read-projection.md)をControl Plane所有の最小Integration Follow-upとして追加した。I1はC0の完了前提であり、C0のWeb差分を再実装しない。
- I1 attempt-01はRequester-only投影のUnit／関連Unit／Lint／DB validateを確認済みだが、専用DB Integrationが未取得のため`partial`収集とした。I1を再受入するまでC0と親の完了判定を進めない。
- I1 attempt-02は`local-test-db`のWorker Host環境プロファイル不足でCodex実行前に停止した。Host／Transportのretry可能な結果であり、I1、C0、親を`BLOCKED`へ変更しない。
- C1はAWOP-07、C2はAWOP-02の未完了範囲に依存するため、I1の開始によってC1／C2を前倒ししない。全子Ticketと親AcceptanceのEvidenceが揃うまで親は`IN_PROGRESS`とする。

## Coordinator受入進捗（2026-09-15）

- `AWOP-09-04-C0-I1`のattempt-05 Report、Control Plane差分、対象Unit／関連Unit、専用`awop_test` Integration 2/2、対象Validationを確認し、I1を`DONE`へ受入した。
- C0のWeb差分はI1の既存Request詳細GET投影との接続を再確認するため、Ticketを`IN_PROGRESS`のままWorker-2へ再レビューDispatchする。C1／C2はそれぞれAWOP-07／AWOP-02依存と正式Write Scopeを確認してから着手する。

## Coordinator受入進捗（2026-09-15）

- C0のattempt-02 Report、既存Web差分、I1 `DONE`後の`contractVersion` adapter smoke、6/6 UI Test、Lint／Typecheck／Build／差分検査を確認し、C0を`DONE`へ受入した。
- C1／C2と親Acceptance Criteriaは未完了のため、親`AWOP-09-04`は`IN_PROGRESS`を維持する。C1はAWOP-07／AWOP-09-01、C2はAWOP-02／AWOP-09-01の依存と正式Write Scopeを確認してから着手する。

## C1 Integration Follow-up（2026-09-17）

- C1 attempt-01で、既存Control PlaneにHuman GateのBrowser向け同一Origin GET／POST APIと固定DTOがないことを確認した。C1のWrite Scopeは新Endpoint／DTOを禁止しているため、[AWOP-09-04-C1-I1](./AWOP-09-04-C1-I1-human-gate-browser-api.md)をControl Plane所有の独立Follow-upとして起票する。
- I1はAWOP-07-07の既存Human Gate Domain／認可／決定／再提出Repositoryを再利用するRoute／Read／DTO境界だけを担当し、共有Process-owned Compositionは[AWOP-09-04-C1-I2](./AWOP-09-04-C1-I2-human-gate-browser-composition.md)へ分離した。I2はAWOP-09-03-C0-I1の`server-bootstrap` Scopeと重複するため、09-03-I1受入後に開始する。
- I1／I2の受入後にC1を再Dispatchし、I1／I2は専用PRを作らず既存の09-04 Control Plane親PR #45へ統合する。
- C1-I1の完了とC1／C2の受入、親AcceptanceのEvidenceが揃うまで、親`AWOP-09-04`は`IN_PROGRESS`を維持する。

## Coordinator再確認（2026-09-16、C2着手前）

- C0／C0-I1とAWOP-09-01は`DONE`のままだが、当時はC1／C2が正式Ticket上`TODO`だった。C1はAWOP-07、C2はAWOP-02の未完了範囲に依存するため、依存を迂回したREADY化やdispatchは行わない判断とした。
- 当時のC1側ではAWOP-07-10が`DONE`、AWOP-07-11／07-12が`TODO`、C2側ではAWOP-02-09とAWOP-02-09-R1が`IN_PROGRESS`だった。これは実行中Attemptの外部Blockerではないため、C1／C2を`BLOCKED`へ変更せず、親を`IN_PROGRESS`で保持した。
- その後AWOP-02-09／R1の受入でC2依存が解放されたため、下記の進行記録に従ってC2を着手した。

## Coordinator PR記録（2026-09-16、C2着手前）

- C0は[Web PR #5](https://github.com/awop-work/awop-web/pull/5)、C0-I1は[Control Plane PR #45](https://github.com/awop-work/awop-control-plane/pull/45)として、受入済み差分をそれぞれのWrite Scopeだけで提出した。
- 親はC0／C0-I1の受入だけでは完了しない。C1／C2の正式Ticket、Acceptance Criteria、検証Evidenceが未完了であるため、親`AWOP-09-04`は`IN_PROGRESS`を維持する。当時はC1／C2をAWOP-07-11／07-12およびAWOP-02-09／R1の依存解放後にREADY化する方針だった。

## Coordinator進行記録（2026-09-16）

- AWOP-02-09／R1はPR #15最終Head `c4f6f36`の必須DB／Schema／Migration／Ownership GateとCI成功を確認して`DONE`へ受入済み。これによりC2のAWOP-02依存を解放した。
- C2の正式Write Scopeを確認し、`READY`へ昇格後、`none`／`web`でWorker-1のattempt-01へDispatchした。現在C2は`IN_PROGRESS`で、既存APIが未提供の場合は新しいControl Plane／Domain／認証境界を追加せず`partial` Reportで不足境界を返す。
- C1はAWOP-07-11／07-12待ちで`TODO`のまま。AWOP-07-11-C0を上流へDispatch済みだが、C1のREADY化はC0受入後に再判定する。C2実装中のため、親`AWOP-09-04`は`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-16）

- C2 attempt-01のpartial Reportを回収した。UI、B-05／B-06表示、既存Read接続、focused Test 7/7、Typecheck、Lint、Build、`git diff --check`は確認済み。
- 既存のProject／Repository／Provider／Runner配布APIが未提供で、C2のWrite Scopeは新Endpoint追加を禁止しているため、未取得部分を完了扱いにしない。C2は`IN_PROGRESS`、PR未提出、親`AWOP-09-04`も`IN_PROGRESS`とする。C1はAWOP-07-11／07-12待ちの`TODO`を維持する。

## Coordinator親PR再編成（2026-09-17）

- 親チケットごとに単一PRを出す方針へ合わせ、C2専用PRは作成せず、既存の09-04 Web系統である[PR #5](https://github.com/awop-work/awop-web/pull/5)へC2の現行10ファイルをfast-forward追加した。PR #5のHeadは`ca3f633`で、C0＋C2の現行Web成果を同じ09-04 Branchへ集約している。
- 09-03のDashboard File、Control Plane API、生成物は09-04 PRへ混在させていない。C2の現行adapterが09-03 Dashboard APIを参照するため、09-04 Branch単独のTypecheck／Buildでは未解決importが残る。これはC2の未確認境界として扱い、`DONE`へ繰り上げない。
- Control Plane側はRepository境界に従い、同じ親の現行成果を[PR #45](https://github.com/awop-work/awop-control-plane/pull/45)へ集約している。C1は`TODO`、C2は`IN_PROGRESS`のため、親`AWOP-09-04`は`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-17、C2 attempt-02）

- C2 attempt-02を`partial`として回収した。Worker Report上の検証は成功しているが、Project／Repository／Provider／Runner配布APIが未提供で、実ブラウザ／認証API確認も未取得のため、C2と親`AWOP-09-04`は`IN_PROGRESS`を維持する。
- C2の独立adapter整理結果は、09-04 Web親PRへ統合してからBranch差分、CI、Acceptance Criteriaを再確認する。親チケット単位のPR方針によりC2専用PRは作成せず、現行のWeb PR #5とControl Plane PR #45を維持する。

## Coordinator親PR統合確認（2026-09-17）

- C2 attempt-02のadapter差分をWeb親PR #5へ`f32d067`として統合し、親PR BranchのLint、Typecheck、全体Test 6/6、C2 focused Test 7/7、Build、`git diff --check`、Web CI成功を確認した。
- C2は承認済みProject／Repository／Provider／Runner配布APIと実ブラウザ／認証API確認が未完了のため`IN_PROGRESS`、親`AWOP-09-04`もC1未着手を含め`IN_PROGRESS`を維持する。C2専用PRは作成しない。

## Coordinator並行開始記録（2026-09-17、C1）

- `AWOP-07`の関連正式Ticket群、`AWOP-09-01`、`AWOP-09-04-C0`、`AWOP-09-04-C0-I1`が`DONE`であることを再確認した。C1の正式Write Scopeを確認し、C2のProject／Runner設定Scopeと競合しないため、C1を`READY`へ昇格した。
- C1を`none`／`web`でWorker-1のattempt-01へDispatchした。C1の成果は親チケット単位のPR方針に従い、専用PRを作らず既存のWeb親PR #5へCoordinatorが統合する。親`AWOP-09-04`はC1／C2の受入と親Acceptance確認まで`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-17、C1 attempt-01）

- C1 attempt-01のReportを確認し、`_collect AWOP-09-04-C1`で`REVIEW / partial`として回収した。Human GateのBrowser API／固定DTOがControl Planeに未提供で、変更Pathはなく、C1の実装差分は発生していない。
- C1はAPI／DTO不足により未充足ACが残るため`IN_PROGRESS`を維持する。新Endpoint／DTOを推測実装せず、C1専用PRも作成しない。親`AWOP-09-04`はC1／C2と親AcceptanceのEvidenceが揃うまで`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-17、C1-I1 attempt-03）

- `AWOP-09-04-C1-I1`の`completed` Reportを確認し、`_collect AWOP-09-04-C1-I1`で`REVIEW / completed`として回収した。I1の7 Path、受入条件、Unit 9/9、直接TypeScript検査、Lint、`npm run db:validate`、`git diff --check`、専用`awop_test` Integration 4/4を確認して`DONE`へ受入した。
- `AWOP-09-04-C1-I2`は、I1と`AWOP-09-03-C0-I1`の両方に依存し、`src/auth/server-bootstrap.ts`のScopeが09-03-I1と重複するため、09-03-I1受入まで`BACKLOG`で保持する。I1の成果は専用PRを作らず、親Control Plane PR #45への統合対象とする。
- C1はI2受入後の再DispatchとUI側の受入Evidenceが残っており、C2も未完了のため、親`AWOP-09-04`は`IN_PROGRESS`を維持する。

## Coordinator Follow-up起票記録（2026-09-17、C2-I1）

- C2 attempt-02の`partial`理由を再確認し、Project／Repository／Provider／Runner設定Read APIの不足はC2のWeb Write Scope外であるため、Control Plane追補[AWOP-09-04-C2-I1](./AWOP-09-04-C2-I1-project-runner-settings-read-api.md)へ分離した。
- AWOP-02、AWOP-09-01、C2の既存adapter、共有Compositionの所有範囲を確認し、C2-I1を`READY`へ昇格して`none`／`control-plane`でDispatchする。C2-I1は親Control Plane PRへ集約し、専用PRは作成しない。
- C1はI2受入後の再Dispatch、C2はC2-I1受入と未取得部分の再確認が残るため、親`AWOP-09-04`は`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-17、C2-I1 attempt-01）

- C2-I1のWorker Reportを確認し、`_collect AWOP-09-04-C2-I1`で`REVIEW / partial`として回収した。Project／Runner設定Read API、固定DTO、Project Scope／Fail-closed検証は実装されたが、Process-owned Composition接続と専用`awop_test` Integrationが未完了である。
- C2-I1は親Control Plane PRへ集約する成果として保持し、専用PRは作成しない。Compositionは既存C1-I2へ集約し、09-03-C0-I1との`server-bootstrap` Scope競合が解消するまでC1-I2を`BACKLOG`で維持する。C2および親`AWOP-09-04`は`IN_PROGRESS`のままとする。
