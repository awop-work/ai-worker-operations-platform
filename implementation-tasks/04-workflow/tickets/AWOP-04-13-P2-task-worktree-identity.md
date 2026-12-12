# AWOP-04-13-P2: Task Worktree identity導出の共有契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md 8.4、8.6〜8.7
- 対応AC：AC-02、AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-P1、AWOP-04-13-R0
- 所有Repository：awop-protocol

## 目的

Control Planeが発行するSTARTとRunnerが既存Worktreeへ導出するbranch／worktreeIdを同じ正規契約にする。既存Branch／Checkpointは変更しない。

## Write Scope

- runner-api/task-worktree-identity.ts
- runner-api/index.ts
- tests/task-worktree-identity.test.ts

## 対象

- [x] R1 Report末尾の最小helper案とRunnerの現行deriveTaskWorktreeIdentityを照合し、taskId／repositoryRunnerBindingId任意／projectId／repositoryId／runnerId／ownerUserId／normalizedRemote／baseBranchからtaskToken、bindingToken、worktreeId、branchNameを同期導出する公開helper／型を提供する
- [x] SHA-256 UTF-8、NUL joinの順序、32桁token、Binding ID省略の空文字、既存prefixをbyte単位で維持する
- [x] 閉じたinput・不正型・prototype／accessor・NUL／control文字・長さを検査する。名前導出をBinding認可やWorktree能力へ読み替えない
- [x] runner-apiの既存Browser consumerを壊さず、不要依存を増やさない。同期hashは既存の移植可能な方法、または明示的なtrusted hash port等の最小方法で提供し、方式をReportする

## 対象外

- Runner／Control Plane Source、P1 wire root／trace変更、既存Worktree rename、Schema／Native VM、外部接続、package／lock、Commit／Push

## 受け入れ条件

- [x] Node cryptoを独立oracleとした現行導出のgolden vectorが一致し、Binding ID有無・UTF-8・各identity field変更を検証できる
- [x] 不正／未知field／NUL・accessor・巨大inputを拒否する
- [x] 公開runner-api import、型検査、build、対象Testとdiff checkが成功し、Browser Import境界を破壊しない
- [x] 実build artifactをCoordinatorへ引き渡し、C1／R1が同じhelperを使える

## 実行Context

Tooling所有protocol WorktreeはRoot配置（src/ではない）。P1の既存dirty Sourceと公開exportを保持する。R1 Reportはresearch/investigations/task-workflow-runner-implementation-20261008.md。C1／R1のconsumer移管と最終結合は後続SnapshotでCoordinatorが担当する。全体Protocol suiteを無条件に反復せず、helperの変更境界と必須build／public importを検証する。

## Coordinator受入Evidence

実差分と11件の対象Test、型／build、公開型consumer、Browser-like importの成功Evidenceを確認した。同期trusted hash portでNode builtin依存を公開barrelへ加えず、現行UTF-8／NUL／token／prefixを保持する。生成物はdist/workflow-protocol-artifacts/p2-d439db02/packageへ保持し、Module SHA-256はd439db0295daefb9403cf6abbb112b2d8a113b47ad95446264c257d389d50e49。P1 Moduleの既存hashも不変。58 emitted fileを両Consumerのローカル依存へ配置し、初回のConsumer importは配置階層誤りで失敗し、受入を訂正する。C1／R1受入までArtifactを保持する。package／lock変更・外部配布・Commit／Pushは行っていない。Consumer導出移管とClean install／最終統合検証は別Gateで継続する。

## Coordinator配置事故の訂正

初回配置で不要なdist/src階層を作り、Consumer exportが実際に読むdist/runner-api/index.jsを更新できていなかった。初回import失敗後に受入Commandを進めた誤りを明記し、IN_PROGRESSへ戻す。Coordinatorが作成した重複生成階層だけを除去し、tsconfigの58 emitted fileを公開exportと同じflat dist配置へ修正した。Sourceは変更していない。次attemptは実差分／既存成功Evidence／修正後Artifact引渡しを読み取り確認し、Source編集や成功済み全体Testの再実行をせずcompletedを返す。

修正後、両Consumerの公開importとNode hash portによる固定golden bindingTokenが成功した。identity Module hashは同じd439db0295daefb9403cf6abbb112b2d8a113b47ad95446264c257d389d50e49。初回失敗を隠さず、Artifact引渡しの読取り確認後に再受入する。
