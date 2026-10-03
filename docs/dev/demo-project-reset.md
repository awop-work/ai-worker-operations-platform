# Demo Projectの再生成

## 対象と状態

この手順の対象は、合成Dataだけを使うDemo Projectと、Demo用Remote Repositoryです。

固定Sourceは `awop-work/awop-demo` のCommit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` です。

実行環境、Project所有者、Project名、実施者、実施日時、Cleanup担当を先に記録し、試験専用として承認された環境であることを確認します。

ローカルの隔離DBでDEMO Projectを作る場合は、採用Control Planeの `npm run demo:project:create` を使います。これは `awop_demo` または `awop_test` のloopback接続だけを受け付け、既存UserをOwnerとする新しいDEMO Project、Admin Membership、Map Version 0、自動Commit／Push／Draft PR設定ONを作ります。既存ProjectのResetやStaging DBへの接続には使えません。コマンドの存在だけで選定Release Candidateへの収録を判断せず、Candidateの実体と専用DB条件を別に確認します。

Project作成とRepository登録は別の操作です。Web PR #19とControl Plane PR #117は`develop`へMerge済みで、Project設定のRepository URLと基準Branchを登録するUI/APIが追加されました。対象のStaging Releaseに反映されたか、登録後にRunnerから利用できるRepository Bindingが成立するかは別途確認します。

製品環境では、Candidateが提供するProject作成UI/APIとProject Settingsを使います。通常ProjectをDemo Projectと同等とみなしたり、自動化設定の手動変更でDemo作成契約を満たしたと扱ったりしません。作成経路でDemo種別と三つの自動化設定ONを確認できなければ停止し、隔離ローカルDB用CommandでStaging Dataを代用しません。Repository登録とProjectに接続されたRunner Bindingも確認してから初期解析を判定します。

## 再生成前の確認

1. Release Candidate、Build、固定Source Commitを記録します。Run間でいずれかが変わった場合は、三回連続Demoの計測を1回目からやり直します。
2. ローカル隔離DBでは `demo:project:create` で毎回新しいProjectを作ります。製品環境では候補に含まれる承認済みのDemo Project作成導線を使います。どちらも以前のProjectを再利用せず、DBを直接消去しません。専用DBまたは適切な製品作成導線が確認できなければ停止します。
3. 新規Projectを作れない場合は停止します。既存ProjectのTaskやMapを消して再利用する手順はありません。
4. 運用者とCleanup担当者を記録します。GitHub Remoteの変更や削除には、Repositoryと対象Branch／PRを列挙した個別の許可を先に得ます。Project削除はAWOP内Dataと保存Fileを復元不能に削除する操作であり、Project SettingsからAdminが実行します。対象Project、影響、保持Evidence、未完了Task／Git操作がないことを確認してから、運用者の明示承認を得ます。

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

[AWOP-09-24](../../implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-24-project-member-removal.md)でProject SettingsにAdmin向け削除導線が追加されました。Project名を取得して一致入力する二段階確認を行い、ServerはAdmin権限、最新Project状態、実行中Task／Claim／Lease／Change Reservation／未完了Git操作を再確認します。条件不一致なら削除しません。削除はAWOP内Project DataとAWOP保存Fileを復元不能に消しますが、GitHub Repository／Branch／PRと利用者のLocal Worktreeは削除しません。これはRun後のGitHub Cleanupの代替ではありません。

Control PlaneにはArtifact retention／body cleanup Lifecycleがありますが、Source確認では運用者がProjectごとのArtifactを確認・保持期限変更・削除するWeb導線を特定できませんでした。Project削除で保持先の保存Fileも対象になりますが、Remote Branch／PRの削除やArtifact専用Cleanupの実行済みとは扱いません。Candidateに具体的なArtifact確認・Cleanup入口がない場合は、Artifact ID、保持先、Cleanup担当を記録して対象を削除せず引き継ぎます。

Project作成、Member設定、Repository Binding、Map初期解析、必要なRemote Cleanupのいずれかが未完了ならRunを `PASS` にしません。未実行は `NOT_RUN`、途中で判定できない場合は `ERROR` とし、[AWOP-11-04](../../implementation-tasks/11-release-plan/tickets/AWOP-11-04-new-user-rehearsal.md)の実施記録とTest Case Registryの結果に反映します。

## 別端末で必要な入力

- 同一Release Candidate、Build、固定Source Commit
- 試験用環境とProject作成権限を持つ利用者
- OwnerとMemberの利用者、および招待を受け取れる経路
- `demo:project:create` と専用DBに接続するControl Planeを含むRelease Candidate
- 固定Sourceを参照できるRemote RepositoryとRepository Bindingの製品導線
- Projectに接続済みで初期解析に対応する `AVAILABLE` Runner
- 作成したBranch／Draft PRのCleanup対象を特定できるRun記録と、その操作に対する明示許可
- Admin権限とProject Settings削除導線、Projectの不可逆削除承認、保留中操作がないことの確認
- Artifact確認・Cleanup導線または、Artifactを削除せず保持する責任者と方針

Project作成UIとRepository登録UI/APIは採用Web／Control Plane Sourceにあります。対象Release Candidateへの反映と、Runnerが登録済みRepositoryを使えることを確認してください。接続先、認証方式、Runner登録手順、Artifactの運用者向けCleanup導線は推測しません。運用者はそれぞれの製品導線とCleanup方針を確認し、Project削除は対象・影響を確認して明示承認を得るまで実行せず、End-to-End Demoの受入を保留します。

## C1受入検証とCI回帰検証

正式受入には `awop-work/awop-demo` の固定Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` をCheckoutしたCloneを使います。`AWOP_11_02_C1_DEMO_SOURCE_PATH` でCloneを指定し、専用`awop_test`と `RUN_DATABASE_INTEGRATION=1` を設定して `tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts` を非Skip実行します。TestはCloneへ書き込まず、固定Commitと実Git解析候補19件を照合します。

PR CIのCritical database gatesは `tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts` の合成Sourceで同じ製品経路を回帰検証します。Private Demo Sourceへの接続を要する正式受入Testとは別のGateです。CI回帰成功だけで固定Demo Commitの受入成功とは扱いません。固定Commit、Analyzerまたは初期解析経路が変更された場合は正式受入Testを再実行してEvidenceを更新します。
