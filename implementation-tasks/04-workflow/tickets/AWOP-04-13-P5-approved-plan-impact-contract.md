# AWOP-04-13-P5: 承認済みTask PlanのPlanned Impact共有契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：requirements/04-workflow.md 7.3、requirements/08-maps.md 13.10
- 対応AC：AC-02、AC-03、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-P1、AWOP-04-13-C4
- 所有Repository：protocol

## 目的

V1 attempt-18が再現した、Control PlaneはplannedImpactを受理するが公開RunnerApprovedTaskPlanTask parserが拒否する不整合を解消する。既存初期Plan Admissionに必要な情報を共有契約で検査・保持する。新しい製品機能や判定方式を追加しない。

## Write Scope

- runner-api/runner-protocol-contract.ts
- runner-api/planned-task-impact.ts
- runner-api/index.ts
- tests/runner-protocol-contract.test.ts
- tests/planned-task-impact.test.ts
- dist/approved-plan-impact-p5-attempt01

## 対象

- [x] 既存CPのPlannedTaskImpactとparseTaskImpactを読取り、projectId／repositoryId／mapVersionId／mapNodeId／accessMode／operation／beforeState／afterState／evidenceの意味と制約を共有型・閉じたparserへ一致させる
- [x] 承認済みPlan taskのplannedImpactを公開Conversation Resultの検査・immutable投影で保持する。既存optional用途は維持し、欠落をAdmission成功へ変換しない
- [x] 未知field／accessor／別Project Evidence／不正識別子・accessMode／巨大・循環・不正Stateを既存安全境界で拒否する。Node builtinやRuntime依存を公開importへ追加しない
- [x] CPが共有型・parserへ移行する最小PathとRunnerの生成指示／parser Consumerの必要変更をReportする。Consumer Sourceは編集しない
- [x] 正規build出力だけを独立ローカルArtifactとして所有Worktree distへ保持し、全file manifestと実公開import・P1／P2／P4不変を確認する

## 対象外

- Runtime Consumer Source、DB・Schema、package／lock、外部接続・配布、Commit／Push
- plannedImpactの削除、任意JSONを無検査で通すこと、現在Map／Evidence／認可／Conflict／AdmissionのServer照合をProtocol形状検査で代用すること

## 受け入れ条件

- [x] 現V1 plannedImpact付きPlanが実public importで検査・保持され、旧用途と不正・巨大・副作用入力の拒否が確認できる
- [x] 型／対象Unit／build／Browser import／diffが成功し、P1／P2／P4契約に回帰がない
- [x] 正規Artifact実体・checksumとConsumer移行点が引き渡される

## 実行Context

根拠はV1 attempt-18 Reportと固定dist/continuity-v1-attempt18の公開境界再現。CPのtask-plan-workflow-impact.tsとsupervisor-proposal-contract.tsは読取りのみ。新しいTask JSONを作らない。Artifactは全Consumer受入まで保持する。CP／Runnerの実依存配置とRequester Artifact再生成はCoordinatorが所有し、正常Plan受理はV1で後続検証する。

## Coordinator受入Evidence

実差分と125行のclosed parser・公開Plan投影を確認し、Workerの185 Test／型／build／公開境界74件成功を再利用した。Artifact実体63fileをmanifestに対して全hash・byte数照合し、CP／Runnerの実node_modulesへ同じ生成物を配置して各file hash一致を確認。両Consumerで実public importと正常parsingが成功した。manifest SHA-256は2e51676a6c1b27868f376d0207654b8878223e2df2003035ff6b482c1ca60dfb。配置前Artifactを各Consumer dist/protocol-before-p5へ保持し、共有Artifactは全Consumer受入まで削除しない。package／lockのclean install固定は未変更。CPローカルparserの共有化とRunner生成指示、Requester Artifact再生成・V1実DBは後続であり、本Ticketの完了を一連DONEの証明としない。
