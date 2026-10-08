# AWOP-09-19-C19-R18-C: Web自己割当と受領のServer接続

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 所有Repository：awop-control-plane
- Environment Profile：none（HostのDB環境注入不在。専用DB検証は下記の分担で維持）
- 対応要件：requirements/06-task-assignment.md 9.1、AWOP-09-19-C19-R18
- 対応AC：本人操作・Atomic受領・既存Runner指示への接続・否定/競合検証
- 依存：なし（既存明示担当/CLI受領の実装はbaseに含まれる）
- 開始Head：0852b3570ab0a290a771f0f7b14768bc16aa40bf

## 目的

認証済みWeb利用者の自己割当保存を、既存の正式Task受領・耐久実行指示へ接続する。

## Write Scope

- `dist/r18-self-receipt/`
- `src/app/api/projects/[projectId]/tasks/[taskId]/assignment/`
- `src/control-server/task-assignment/`
- `src/control-server/persistence/task-assignee-repository.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/runner-transport/task-transport.ts`
- `src/control-server/conflict/conflict-decision-application.ts`
- `tsconfig.control-plane-tests.json`
- `tests/unit/awop-05-11-c1-task-transport.test.ts`
- `tests/unit/awop-07-03-conflict-decision-application.test.ts`
- `tests/unit/auth-server-bootstrap.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/task-assignment/`
- `tests/integration/web-self-task-receipt.test.ts`
- `tests/unit/web-self-task-receipt.test.ts`

## 実装方針

既存assignment Routeとoperation/repository、正式CLI receiptとproduction compositionを照合し、共通の受領Transactionを再利用する。Web Sessionを本人性の根拠とし、Runner Device Credentialの捏造やCLI identity/sessionの合成をしない。既存の本人Runner/Project/Repository Binding・Session・provider解決を再利用してdurable execution Commandまで接続する。自己割当がREADYの受領条件を満たさなければ担当変更もrollbackする。他人/未割当変更は従来の割当のみ。APIの必要最小拡張をReportへ確定記載し、Webが本人選択/既に本人への割当を区別できる情報・受領成功/拒否reasonを提供する。開始済み/WAITINGの担当保存を受領や再開として扱わない。

## 受け入れ条件

- [x] 未割当または別担当の未開始Taskへ本人を保存すると、自己割当・Claim/Lease/Reservation/Execution/Outboxが一つのTransactionで成立する。
- [x] 既に本人へ割当済みの未受領Taskも受領可能。他人/未割当変更は受領しない。
- [x] 本人性・CSRF/Origin・Role/ACTIVE membership・Task version・依存・競合・Queue・Runner枠・有効Bindingを再確認する。拒否時に割当や部分受領を残さない。
- [x] 再送/Web-CLI同時受領/担当変更と指示送信競合を安全に扱い、二重ClaimやCommandを作らない。
- [x] 本番composition/Routeから既存Runner command transportへ到達する。受領結果と理由のAPI契約をWebへ引継げる。
- [x] 型検査・対象Unit/Route・専用DBの成功/拒否/競合検証とdiff checkが成功。skipを成功として報告しない。

## 対象外

Schema/Migration、Runner/Protocol、Web、Ticket/Summary、Commit/Push、Request/Impact source。追加の接続Pathが不可欠なら必要Pathと理由をpartial Reportで返す。公開APIの既存CLI受領動作を壊さない。

## 実行Context

Group ID：AWOP-09-19-C19-R18。Group Branch：coordination/web-self-receipt-20261008。Integration target：coordination/initial-analysis-progress-20261006のOwner Sessionと通常checkout。WorkerはOwner Sessionから `cd dist/r18-self-receipt` した専用linked worktreeだけを編集する。開始branch/headを確認し、元Sessionや通常checkoutのRequest/Impact/Sidebar差分を変更しない。既存node_modulesのread-onlyリンクは許可するが、リンク先の依存を変更しない。ReportのPathはGit root相対。

## 回収と再開の記録

### attempt05とCoordinator最終検証

変更2 Testを確認・回収。Coordinatorの標準compileが成功し、専用DBの28ケースが28 pass・0 fail・0 skipとなった。通常/SessionのControl Plane20 PathとWeb6 Pathへ限定反映済み。既存の他Sourceを保持した。Evidenceは`acceptance-artifacts/AWOP-09-19-C19-R18/database-verification.md`と`local-reflection/verified.json`。DBが未実施というpartial理由は解消した。最終Reportでは同一Snapshotの成功検証を繰り返さず、既存SourceとCoordinator Evidenceの対応を確認する。新しいSource変更や全体check/CIを追加しない。本Ticketで残っていたDB Gateを確認してcompleted Reportへ引き継ぐ。

### attempt03とCoordinator DB確認

### attempt04回収と専用DB再検証

Reportと変更2 Testを回収。正式COMPLETE_SETUP/RECONCILEのfixture修正を確認。Coordinatorで標準build:control-plane-tests:compiledを実行し成功。修正後の専用隔離schema DB Gateは28件中25 pass・3 fail・0 skip。基本受領・再送・Runner transportの指示取得/結果受理・各拒否rollback・Web/Web競合・production Queue policy拒否・一般Provider境界は成功。残る失敗は「already assigned self can receive; other assignment and unassignment never receive」と「Web and CLI receipt race shares the same Claim and Outbox boundary」がCONFLICT_DECISION_REPOSITORY_STORE_UNAVAILABLE、「waiting denial rolls back assignment and leaves no partial receipt」がERR_TEST_FAILURE。

前2ケースは本人割当後のrefreshConflictDecisionで失敗。ConflictDecisionのprojectId/inputSnapshotIdは一意制約であり、本人割当がsnapshotを変えない場合の再作成を照合する。fixtureは同一snapshotの既存判断を正しく利用し、永続判断の一意性を変更しない。WAITINGケースは直接displayStateを更新しているため、DBの正式なWAITING制約を満たしたfixtureで暗黙受領/再開の拒否を検証する。いずれも既存境界を緩和せず、実fixtureの意図とDB状態を一致させる。同じTicketで局所修正し、Coordinatorの専用DB Gateへ引き継ぐ。今回のschemaは削除済み。通常Sourceはまだ未反映、受入は未実施。

個別診断では最初の正常ケースのreasonCodeはRUNNER_UNAVAILABLE。fixtureはrunnerをAVAILABLEで作成した後にauthentication.connectSessionを呼ぶが、既存connectSession実装はrunnerをPAUSEDへ変更する（runner-authenticationの接続処理）。fixtureが接続後に受領意思・安全条件を満たした利用可能状態を作れているか照合する。実行対象の安全条件やRunner状態の認可を緩和してTestを通さない。正常ケースのTest setupを既存の受領可能なfixtureと比較し、拒否系が意図した理由へ到達することを確認する。修正後にCoordinatorが同じ専用DB Gateを再実行する。新たなSource変更が不要ならTest fixtureだけに限定する。

Reportと20 Pathを確認・回収。本番policy配線、厳密なWeb受領metadata、transport結果とWAITING後の境界、標準Test compileは実装済み。型検査・標準compile・対象35テスト・auth/CLI/Provider28テスト・最終対象24テストとLint/diff checkの成功Evidenceを確認。Coordinatorの専用loopback awop_test隔離schemaで自己受領/既存担当変更を実行した結果は27件中13 pass・14 fail・0 skip。最初の正常ケースがTASK_ASSIGNMENT_RECEIPT_REJECTEDとなることを個別診断で確認。成功・否定系・競合のDB Gateは未達。実装修正としてIN_PROGRESSを維持し、通常Sourceへ反映・受入はまだ行わない。今回作成したschemaは各検証後に削除済み。生ログ/接続秘密値は記録しない。

### attempt02回収と継続

Reportと10 Source/Test Pathを確認・回収。型検査、対象compile、Unit/Route6 pass・0 skip、対象Lint/diff check成功。専用DB未実施、本番composition/transport/provenance未接続のためIN_PROGRESS。追加ScopeはWeb受領を既存の本人Local RunnerのAI CLI実行へ接続するために必要。requirements/05-local-runner.mdのLocal CLIにはProject Provider/Adapter許可を要求しない規定に従い、Server生成の明確なWeb受領provenanceを照合する。一般Provider実行の認可・Audit、Runner owner/session/binding/lease/Task version検査を省略・緩和しない。すべてのWEB payloadをCLIと扱わず、Producer/Consumerの正式な形と本人性を検証する。WAITING後の既存明示再開条件を保ち、担当者保存で再開しない。標準test compileへ新Testを登録。既存dirty tsconfigの差分はCoordinator統合時に保持する。DB実行不可ならpartialで返し、Coordinator専用schemaで受入検証する。

Webへ渡すAPIはPOST expectedVersion/assigneeUserIdを維持。TaskAssignmentViewにcurrentUserId:string、canReceiveSelf:boolean、receipt:null|{status:ACCEPTED|DUPLICATE,executionId:string}を追加。canReceiveSelfは操作可能状態/Roleの表示用であり、全eligibility成立の保証ではない。受領拒否は409でerror:TASK_ASSIGNMENT_RECEIPT_REJECTED、reasonCode、retryAt。fieldの名前/意味を変更する場合はCoordinatorへ先に報告する。

Hostのlocal-test-db環境source不在によりCodex exec前に停止。Source変更なし。外部DB障害とは確認されていないためBLOCKEDへ変更しない。noneで実装・型検査・対象Unit/RouteとDB Test作成を進める。DB接続の秘密値をSource/Reportへ記載しない。既存Coordinator検証の `/private/tmp/awop-r16-map-db-gate.mts` が、既存ローカルcontainer awop-local-postgresのCredentialをメモリ内で使いloopback awop_testの専用schemaで検証した手順として残る。WorkerはDBテストを実行できる場合だけ同じ安全な手順を再利用し、できない場合は対象実行Commandと必要設定をpartial Reportへ引き継ぐ。Coordinatorが本Ticket専用schemaのDB成功/拒否/競合を確認してから受入する。開発DBを代用せず、受入条件のDB検証を削除しない。Session再起動は行わない。

## 最終受入

attempt06はファイル変更なし。Reportを回収し、現在のSourceと保存済みCoordinator検証・ローカル反映Evidenceの一致を確認。全ACの実差分・型検査/対象Test・専用DB28件成功・既存差分保持を確認し受入する。Commit/Push/PRなし。
