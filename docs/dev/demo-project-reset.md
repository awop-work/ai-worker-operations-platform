# Demo Projectの再生成

## 対象と状態

この手順の対象は、合成Dataだけを使うDemo Projectと、Demo用Remote Repositoryです。

固定Sourceは `awop-work/awop-demo` のCommit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` です。

実行環境、Project所有者、Project名、実施者、実施日時、Cleanup担当を先に記録し、試験専用として承認された環境であることを確認します。

ローカルDemoのProject作成にはControl Plane PR #119の `npm run demo:project:create` を使います。この運用者用コマンドはloopbackの `awop_demo` または `awop_test` だけに接続し、既存UserをOwnerとするDEMO Projectを作成します。通常のWeb Project作成はSTANDARDであり、Demo再生成には使いません。

Project作成とRepository登録は別の操作です。Web PR #19とControl Plane PR #117は`develop`へMerge済みで、Project設定のRepository URLと基準Branchを登録するUI/APIが追加されました。対象のStaging Releaseに反映されたか、登録後にRunnerから利用できるRepository Bindingが成立するかは別途確認します。

このローカル作成コマンドが含まれるControl Planeと、同じ専用DBを使う製品環境を準備します。Stagingで通常Projectを作成し、手動で自動化設定をONにする操作はDEMO作成時の契約を満たすEvidenceに算入しません。Repository登録とRunnerからの利用も確認してから製品Demoの初期化を判定します。

## 再生成前の確認

1. Release Candidate、Build、固定Source Commitを記録します。Run間でいずれかが変わった場合は、三回連続Demoの計測を1回目からやり直します。
2. 専用Projectを毎回 `demo:project:create` で新規作成します。以前のProjectを再利用したり、DBを直接消去したりしません。対象環境にこのコマンドと専用DBがない場合は停止します。
3. 新規Projectを作れない場合は停止します。既存ProjectのTaskやMapを消して再利用する手順はありません。
4. 運用者とCleanup担当者を記録します。GitHub Remoteの変更や削除には、Repositoryと対象Branch／PRを列挙した個別の許可を先に得ます。

## ProjectとMember

Control Plane Repositoryで次の入力を設定し、 `npm run demo:project:create` を実行します。接続情報は秘密情報として扱い、Evidenceへ記録しません。

- `AWOP_DEMO_DATABASE_URL`：Migration適用済みのloopback `awop_demo` または `awop_test`
- `AWOP_DEMO_OWNER_USER_ID`：対象DBに存在する、運用記録で確認したUser ID
- `AWOP_DEMO_PROJECT_NAME`：今回のRunを識別できる名前

コマンドはcurrent Restore GenerationとOwnerの存在を確認し、Project RepositoryのTransactionでDEMO Project、Admin Membership、Map Version 0、自動化3設定ONを作成します。出力されたProject IDを控え、同じ専用DBを使うWebのProject一覧から選択します。Control Plane側の詳細は `docs/dev/demo-project-creation.md` を参照します。

Project作成者がOwnerになります。必要なMemberはProject設定のメンバー画面から招待し、招待先の利用者が参加を完了したことを確認します。

Project ID、Owner、参加済みMemberを記録します。Project外の利用者や以前のDemo ProjectのMemberが今回の参加者一覧に混じっていないことを確認します。

## Repository BindingとProject設定

Project設定のRepository欄に固定Sourceと基準Branch `main` が表示され、状態が稼働中であることを確認します。

対象ReleaseにWeb PR #19とControl Plane PR #117が含まれることを確認したうえで、Project設定のRepository登録フォームに固定SourceのURLと基準Branch `main` を入力します。登録後に再読み込みし、同じProject ID、Repository、基準Branchと稼働状態が表示されることを確認します。登録済みRepositoryが表示されない場合やRunnerから利用できない場合は先へ進みません。

Project設定を再読み込みし、自動Commit、自動Push、Draft PR作成が作成時点からすべてONであることを確認します。OFFの場合は手動変更で補わず、DEMO作成契約の不一致として停止します。

## Mapの初期解析

Project Maps画面を開き、選択中のProject IDとRepositoryが今回作成したProjectのものだと照合します。

初期解析にはProject Admin、登録済みRepositoryと基準Branch、`REPOSITORY_READ` および `MAP_DRAFT_SUBMIT` を扱える、Projectへ接続済みで `AVAILABLE` のRunnerが必要です。

Maps画面の「初期分析を開始」を使い、固定Source CommitをCheckoutしたRunnerで通常の解析を実行します。Commitが一致しない場合、Runnerが未接続の場合、または解析が開始できない場合は中止します。

Runnerが解析Draftを作った後、Maps画面で対象ProjectとSourceを確認し、通常のDraft提出・確認操作を行います。解析完了後にMapのVersion、解析元Commit、Map内容、Task件数を記録します。

リセット直後のMap Version 0は解析前の初期状態として記録します。解析後のMap Versionを0と記録してはなりません。解析前後の値やCommitが画面で確認できない場合、AC-09のEvidenceは未成立です。

## Run後の確認とCleanup

各RunのRequest、Task、Project ID、初期Map Version、解析後Map Version、Source Commit、作成したBranch、Draft PR、Artifactの識別子を既存の製品記録から控えます。証跡にはSecret、Cookie、認証Token、接続情報、Raw Log、端末の絶対Pathを含めません。

Project単位で新規作成するため、以前のProjectのTaskとMapは新しいProjectの範囲に入りません。Project間の分離は、今回のProject Dashboard／Maps画面と既存Audit記録でProject IDを照合します。

Remote Branch、Draft PR、Artifactの自動Cleanup API／画面は確認できませんでした。GitHub上では、Run記録から今回作成したと特定でき、個別許可の対象に含まれるBranchとDraft PRだけをCleanup対象にします。所有者を確認できないResourceは削除せず、運用者へ引き継ぎます。

Project自体とProject内Artifactの削除・保持期限設定も既存画面から確認できませんでした。試験終了後もProjectは残るため、Project ID、残存Resource、保管責任者をCleanup記録に残します。

Project作成、Member設定、Repository Binding、Map初期解析、必要なRemote Cleanupのいずれかが未完了ならRunを `PASS` にしません。未実行は `NOT_RUN`、途中で判定できない場合は `ERROR` とし、[AWOP-11-04](../../implementation-tasks/11-release-plan/tickets/AWOP-11-04-new-user-rehearsal.md)の実施記録とTest Case Registryの結果に反映します。

## 別端末で必要な入力

- 同一Release Candidate、Build、固定Source Commit
- 試験用環境とProject作成権限を持つ利用者
- OwnerとMemberの利用者、および招待を受け取れる経路
- `demo:project:create` と専用DBに接続するControl Planeを含むRelease Candidate
- 固定Sourceを参照できるRemote RepositoryとRepository Bindingの製品導線
- Projectに接続済みで初期解析に対応する `AVAILABLE` Runner
- 作成したBranch／Draft PRのCleanup対象を特定できるRun記録と、その操作に対する明示許可
- ProjectとArtifactの保持先、保持責任者、試験後の削除方針

Project作成UIとRepository登録UI/APIは `develop` にあります。対象Release Candidateへの反映と、Runnerが登録済みRepositoryを使えることを確認してください。接続先、認証方式、Runner登録手順、Project／Artifactの削除方法は、この手順で推測していません。運用者は、それぞれの製品導線とCleanup方針が決まるまでEnd-to-End Demoの受入を保留します。

## C1受入検証とCI回帰検証

正式受入には `awop-work/awop-demo` の固定Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` をCheckoutしたCloneを使います。`AWOP_11_02_C1_DEMO_SOURCE_PATH` でCloneを指定し、専用`awop_test`と `RUN_DATABASE_INTEGRATION=1` を設定して `tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts` を非Skip実行します。TestはCloneへ書き込まず、固定Commitと実Git解析候補19件を照合します。

PR CIのCritical database gatesは `tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts` の合成Sourceで同じ製品経路を回帰検証します。Private Demo Sourceへの接続を要する正式受入Testとは別のGateです。CI回帰成功だけで固定Demo Commitの受入成功とは扱いません。固定Commit、Analyzerまたは初期解析経路が変更された場合は正式受入Testを再実行してEvidenceを更新します。
