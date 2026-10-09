# AWOP-04-13-C10: REVIEWから通常統合確認への接続

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/04-workflow.md 7.9
- 対応AC：AC-02、AC-08
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C9
- 所有Repository：control-plane

## 目的

Verifier／Evaluator合格とFinalizer成功後のREVIEW Taskを、通常RunnerのRemote統合観測へ接続し、実際の完了条件を満たすTaskがDONEへ進める。

## 現在の根拠

V1 iteration14実DBはTask state REVIEW／HTTP409／公開INTEGRATION_CONFIRMATION_STATE_CONFLICTを確認。実4工程・COMMIT／PUSH成功・監査なし継続まで通過している。手動target APIのWAITING限定自体は要件7.9に合う。これを一律REVIEWへ緩めてテストを通してはならない。V1 read-only照合ではREVIEWからの通常Integration command producerが未接続。既存の通常caller／command producerが使えるならそれを接続し、新APIを増やさない。

## Write Scope

- tests/unit/awop-05-11-c1-task-transport.test.ts（Snapshot付き統合CommandのJSONB／改変拒否の近い回帰だけ）

- src/control-server/runner-transport/task-transport.ts（利用者のCoordinator直接小修正指示によるSnapshot識別子の固定Command形状整合だけ）

- src/control-server/workflow/task-workflow-production-persistence.ts
- src/control-server/workflow/integration-confirmation-production-composition.ts
- tests/unit/awop-04-13-review-integration-observation.test.ts
- dist/review-integration-observation-validation

## 対象

- [ ] 既存の通常Task継続・Finalizer再開callerを再利用し、REVIEWからread-only統合確認を正規Commandとして発行する
- [ ] 対象Commit／PRは現在のTask／Execution／Snapshotに束縛された受理済みFinalizer結果など既存の確定事実から取得する。任意TargetやFixtureの自己申告を正常経路へ持ち込まない
- [ ] 既存のINTEGRATION_CONFIRMATION command／Runner result parser／Evidence保存／完了判定を再利用する。Task状態の直接変更、Evidenceの合成、DONE直接更新をしない
- [ ] 必要な限定回帰・型・lint・diffと、V1へ渡す独立compiled module／Sourcehash／manifestを同じ作業で完成する

## 対象外

手動WAITING APIの一律緩和、未確認Git成功、認可／TaskVersion／Owner／Runner／Session／Generation／Snapshot／内容一致のguard変更、監査復旧・拡充、503分類、全体Workflow改造、Schema／Migration、新HTTP API、V1 Fixture、Runner／Protocol、外部Git／AI／サービス、Commit／Push、Host再起動。

## 受け入れ条件

- [ ] 正規のREVIEW Taskから、現在の検証Snapshotと受理済みGit結果を使う統合観測Commandが発行される
- [ ] 正当な継続再送で二重Command／二重Git操作が起こらず、stale／別Task／別Execution／別Snapshot／別Generation／Git未成功では発行しない
- [ ] Remote未確認やDONE条件未成立を成功にしない。今回の変更は監査保存をDONE条件へ戻さない
- [ ] 型／限定回帰／lint／diffが成功し、fixed V1へmoduleとSourcehashを引き渡せる

## 検証

- [ ] 正常producer、正当再送、stale／未成功の必要なUnitだけ
- [ ] 正常一連DONEの実DBはCoordinator／V1が変更moduleをoverlayして実行する。既成功ケースの全体反復はしない

## 実行Context

IDLE worker-2へ独立割当。worker-1はV1 attempt23でFixture／固定成果物を担当し、この製品2Pathは変更しない。手動統合要求を呼ぶ現Fixtureは製品修正後に正規通常callerへ接続する。既存callerが別Pathで配線を必要とする場合は、その最小Pathと理由をCoordinatorへ返して待ち、partialで終了しない。最小修正を一つの作業で終わらせ、追加機能・新しいArtifact階層・新規Task JSONを作らない。既存dirty差分と受入済みC9監査コメントアウト、P5／C7／C8／R1成果物を保持する。

## Coordinator直接整合修正

iteration15は実Git成功後transport.claimがthrow。受渡しcanonicalCommandPayload／isCommandPayloadの固定形状がC10新規reviewSnapshotIdを拒否していた。CoordinatorがINTEGRATION_CONFIRMATION／REPOSITORY_COMMANDの完全な5項目形状に限り当該識別子をsafe identifierとして受理し、同じproperty順でdigestを検査する最小修正を直接実施。任意追加keyの受理やdigest検査省略はしない。型・近い正負回帰と正常DBを確認し、保存済みC10完了の追記に根拠を残す。

## Root統合確認での最小継続修正

利用者が残りをRoot直接実施と指示。V1実DBで全Identity一致、Execution.status STARTINGだけが旧Integration Evidence current status一覧から除外されていることを確定。既存Task Transport／Finalizerと同じ現在ExecutionとしてSTARTINGを追加し、Identity／Session／Snapshot／Task REVIEWのguardは維持する。追加Scopeはsrc/control-server/persistence/integration-confirmation-evidence-repository.ts、既存tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.tsだけ。既存正常UnitにSTARTINGを加え、INVALIDATED拒否を維持する。新Ticketや機能を追加しない。最終実DBはV1。

### Root実入力での内容digest整合

V1合成拒否入力を非DBで再現。全Identity一致・実Commit／Remoteの内容hashも承認Snapshotと一致するが、既存parseContentがchangeKindを除く旧内容へ正規化し、その別digestだけを比較／保存していた。src/control-server/workflow/integration-confirmation-contract.tsで実入力から検証済みRunner digestを承認Snapshotと照合し、同じmanifestを保存・再送時にも保持する最小修正。旧内容形式の既存正規化も維持する。追加Scopeは同Sourceと既存tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts。内容改変・Repository違いを拒否し、両既存digestの保存JSON再parseを既存Unitで確認する。Rootのみ実施、Worker割当なし。

### 通常REVIEWの最終Fact保存

iteration25でIntegration Result受理／Evidence保存成功後、確認POSTがSTATE_CONFLICTを返した。既存Web／DomainはREVIEWを認める一方、implementation-done-fact-repository.tsがWAITINGのみへ制限していた。Rootが通常REVIEWを既存承認済みEvidence／DONE条件／Assignee／Version／Execution照合の下で受理し、待機情報検査は手動WAITINGの場合だけ維持する。楽観更新は読んだTask状態を条件にし、既にREVIEWなら同状態への余分なtransitionを行わない。追加Scopeは同Sourceと既存tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts。正常両状態と既存stale／権限／競合拒否を確認する。Rootのみ、Workerなし。

### Web確認入口の通常REVIEW整合

iteration26は同じ最終POSTで409。Fact writerの手前にも、Web confirmがWAITING専用だった。Rootは同confirmの1行だけREVIEWを追加する。手動target request側のWAITING専用guardは変更しない。追加Scopeはintegration-confirmation-web-operation.tsと既存awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts。既存confirm Unitを両状態へ拡張、stale／未受理Evidenceは拒否のまま。正常V1に既存DONE条件のfalse項目だけを出す閉じた診断を付け、偽DONEや条件削除はしない。

### 利用者承認の第一フェーズ完了条件

Map同期は次フェーズへ送り、baselineMapUpdatedをDONE必須条件から外す。未同期のfalseは保存・表示する。初期NULLの完了条件は、appendReviewIntegrationObservationの現在Snapshot／契約／Execution／全成功Git Result／Task REVIEWとwaitingInfo=nullを再照合した後だけ原子的に初期化し、integrationConfirmedはfalseのまま保持する。実Remote確認と承認後だけDONEへ進む。追加Scopeはsrc/control-server/task-assignment/task-state-lifecycle.tsと既存関連Unit。V1は今回Map非同期を明示して正常DONEを確認する。Worker使用なし。
