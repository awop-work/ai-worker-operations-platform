# AWOP-04-13-C7: Admin割当後の本人受領の整合

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：requirements/06-task-assignment.md、requirements/04-workflow.md 7.3
- 対応AC：AC-02、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C4、AWOP-04-13-P5
- 所有Repository：control-plane

## 目的

V1の実DBでAdmin割当200・Execution0後、本人受領が409 TASK_ASSIGNMENT_RECEIPT_REJECTED／TASK_NOT_RECEIVABLEとなる不整合を修正する。管理者の割当は実行を開始せず、本人の明示受領で一度だけ開始する既存要件を満たす。

## Write Scope

- src/control-server/persistence/task-assignee-repository.ts
- tests/unit/awop-04-13-assigned-self-receipt.test.ts
- tests/integration/awop-04-13-assigned-self-receipt.test.ts
- dist/assigned-self-receipt-validation
- dist/assigned-self-receipt-validation-loop

## 対象

- [x] V1指定Reportと通常割当／自己受領の実差分を読み、割当後Task version、保存Repository、Queue、現在Conflictの最初の不整合を特定する
- [x] 正規の割当transactionで必要な現在性再照合を行う最小修正。既存Conflict Decision／Admission APIを再利用し、FixtureでNO_CONFLICTやVersionを直接updateして通さない
- [x] 本人以外の受領・旧version・並行割当／重複受領・rollbackを守り、Admin割当のみでExecutionを作らない

## 対象外

- C1所有web-self-task-receipt.ts／cli-task-receipt-production.ts／Transport／Factory、C5 Plan handoff、C6／V1 Fixture、Runner／Protocol、Schema、新UI、外部操作、Commit／Push
- TASK_NOT_RECEIVABLE拒否の一律削除、ConflictやQueue現在性の迂回、本人明示受領の省略

## 受け入れ条件

- [x] 通常APIの別Admin割当後、本人受領が成功しExecutionは一件。重複・旧version・別本人は冪等または拒否される
- [x] 型／対象Unit／専用DBの正常・否定・rollback／diffが成功する。固定HostがDB不可の場合は最初の正規失敗段階と独立Snapshotをまとめて返す

## 実行Context

## Coordinator DB feedback

### iteration-03 最終DB結果

Rootが現在Sourceをscoped tsc --noEmitで確認した結果、C7変更Pathには診断なし。唯一の未解決はC6所有initial-analysis-runner-draft-ingress.ts:15 TS2305（公開runner-apiのcomputeInitialImpactSupervisorInputDigest未export）。C6担当ペイン7へ正規Artifactの公開exportとConsumer配置を通知済み。C7は新Scopeを追加せず、この依存補完後にscoped型Gateだけ確認する。実DB5成功は保持して反復しない。

同じArtifactの残る4件は4 pass／0 fail／0 skip。Queue revision／FIFO保持、既にstaleのConflictを許可へ変換しないこと、並行Admin割当と重複本人受領でExecution一件、Audit失敗時のTask／Queue／新Decision rollbackを確認。Migration／所有schema cleanup成功。正常一件と合わせ5件すべて成功、反復しない。

担当Scopeの実差分・最終Artifact hash・既存成功Unit／lintを照合し、必要なscoped型Gateを補完して最終Reportを返す。C6の型エラーがまだ残る場合は変更Pathに診断がない事実と正確なScope外code／Pathを報告し、C6 Sourceを直さない。C7 DBは完了済みであり、型補完のため同じDBを再実行しない。正式受入とV1引渡しはCoordinatorが担当する。

### iteration-03 正常一件

readyの3 Artifact hashを照合し、固定iteration-03の正常一件が1 pass／0 fail／0 skip。Migration／所有schema cleanup成功。Admin割当はExecutionを作らず、旧DecisionとFIFOを維持し、現在Conflict allowed・本人受領200・Execution一件・旧version拒否／重複受領を確認した。正規Contract Fixture修正で成立しており、製品guardを緩めていない。成功正常一件は反復せず、同Artifactで残る4件をCoordinatorが検証中。Workerは結果を待って必要なら同作業で修正を続ける。

### iteration-02

正常一件は0 pass／1 fail／0 skip、Migration／所有schema cleanup成功。本人受領前に追加した正規TaskContractVersionStore.readのassertで失敗し、固定compiled Test83行、store114／122／402／445行へ到達。専用FixtureのContract正本が通常START factoryから読めないことが確認できた。既存web receipt fixtureはTask comment fixture由来であり、そのContract内容・digest・承認・Repository／Scope参照を公開TaskContract parserと正規Version storeの制約へ整合する。型だけcastせず、正規parserで構築する。製品Contract validatorや受領guardを緩めない。同attemptで修正しiteration-03へ進める。Rootは正常一件から確認する。全5件の反復は不要。

### iteration-01

ready記録の3 Artifactのhash一致を確認。正常一件の実DB結果は0 pass／1 fail／0 skip。Migration／所有schema cleanup成功。Admin割当と現在Conflict allowedまでは通るが、compiled専用Test81行の本人受領が503（期待200）。Policy追加だけでは解消していないため、その正常Routeの公開error／reasonCodeを既知enum・固定fieldだけで取得し、Receiptの最初の拒否段階を特定して修正する。原因を再びPolicy不足と決めつけない。FixtureのTask Contract／START factory入力と実正本の整合も確認する。Raw JSON／Error／SQL／IDsを出さない。同attemptでiteration-02を保持して修正・検証を続ける。全5件を盲目的に反復せず正常一件を先行する。

### attempt01回収と最初のDB結果

実差分／5 Unit／Lintを確認しpartial Reportを回収した。Sourceは割当前の許可済みConflictに対しTask参照以外の不変を再検査し、新しいimmutable Decisionで割当後revisionを照合する。旧DecisionとFIFOを維持する。現在SnapshotはC6編集中Sourceの3型エラーを残してemitしているため、型Gate成功としない。C6所有者の修正後に必要なscoped型Gateだけを補う。

固定dist/assigned-self-receipt-validationの正常一件は0 pass／1 fail／0 skip、Migration／所有schema cleanup成功。Admin割当、旧Decision保持、FIFO、現在Conflict allowedまでは通過。compiled Test76行の本人受領HTTP期待200に対し503。FixtureのcreateTaskAssigneeOperation(db, clock)は第3引数のreceiptAdmissionPolicyを渡しておらず、通常Factoryは既存configured policyを第3引数へ渡す。既存createAdmissionPolicyで専用Fixtureの測定用budgetを明示し、未設定時の503ガードを緩めない。正常一件を先行して新Artifactを別名で保持し、その後否定・並行・rollbackを続ける。

次作業でcompileだけを返して終了しない。固定HostはDB TCP／承認不可であるため、独立Artifactが揃った時点でdist/assigned-self-receipt-validation-loop/iteration-01/ready.jsonへTest Pathとhashだけを記録し、CoordinatorがこのTicketへ返す同iterationのDB結果を待って同作業で修正を続ける。WorkerはTicketを書かず、DB環境不足の再試行を反復しない。Rootの安全DB実行と必要な失敗feedbackを同作業内で受ける。外部前提が新たに不足した場合のみまとめてReportする。正式Task JSONは作らず、readyは生成Artifactの引渡し情報だけである。

根拠はdocs/dev/task-workflow-continuity-p5-validation-20261008.md、固定V1 dist/continuity-v1-p5-artifactの本人受領577行。C1のReceipt三Pathは読取りだけ。追加Sourceが必要なら最小Pathと理由を返し、同時編集しない。失敗したら同じ作業で修正・影響検証を継続し、compileや診断一件だけで終了しない。成功済み無関係な全体Testを反復しない。固定HostのTCP EPERMはCoordinatorがDBを補う。Task JSONは作らない。

## Coordinator最終受入確認

最終Reportを回収し、iteration03の実DB5件成功・Unit／lint／Artifact照合を採用した。C6の公開digest helper配置後、iteration03設定で現在Sourceのscoped tsc --noEmitがexit0となり残る型Gateを補完した。成功済みDBは反復していない。担当差分・FIFO／旧Decision保持と再照合条件を確認。ArtifactはV1受入まで保持する。C7の完了はV1一連DONEやProduction OSの成立を意味しない。
