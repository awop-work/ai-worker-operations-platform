# Demo Projectの再生成

## 対象と状態

この手順の対象は、合成Dataだけを使うDemo Projectと、Demo用Remote Repositoryです。

固定Sourceは `awop-work/awop-demo` のCommit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` です。

実行環境、Project所有者、Project名、実施者、実施日時、Cleanup担当を先に記録し、試験専用として承認された環境であることを確認します。

Project作成は、WebのProject Switcherにある「新しいプロジェクト」から行えます。これはControl Planeの `POST /api/projects` を呼び出し、作成したProjectへ移動します。Project作成APIは認証済みSessionとCSRF検証を要求し、Bodyは `{ "name": "..." }` です。このUIとAPIは `develop` に反映済みです（Web PR #16、Control Plane PR #113）。

Project作成とRepository登録は別の操作です。Web PR #19とControl Plane PR #117は`develop`へMerge済みで、Project設定のRepository URLと基準Branchを登録するUI/APIが追加されました。対象のStaging Releaseに反映されたか、登録後にRunnerから利用できるRepository Bindingが成立するかは別途確認します。

Project作成UIが含まれる環境では、画面から新規Projectを作成できます。ただし、Repository登録とRunnerからの利用が対象環境で確認できない場合はそこで停止します。未承認の直接API呼び出しや独自Scriptで不足部分を補わず、Project作成だけで製品Demoの初期化完了とは扱わないでください。

## 再生成前の確認

1. Release Candidate、Build、固定Source Commitを記録します。Run間でいずれかが変わった場合は、三回連続Demoの計測を1回目からやり直します。
2. 専用Projectを毎回新規作成します。Project Switcherの「新しいプロジェクト」から作成し、現行UIではProjectの削除操作を確認できないため、以前のProjectを再利用したり、DBを直接消去したりしません。対象環境に作成UIが含まれない場合は作成手段を推測せず停止します。
3. 新規Projectを作れない場合は停止します。既存ProjectのTaskやMapを消して再利用する手順はありません。
4. 運用者とCleanup担当者を記録します。GitHub Remoteの変更や削除には、Repositoryと対象Branch／PRを列挙した個別の許可を先に得ます。

## ProjectとMember

Project SwitcherでProject名を入力して作成します。認証済み利用者のSessionとCSRF検証を使い、新しいProject IDへ遷移したことを確認します。Project作成画面のない古い環境では、このAPIを独自に呼び出さず停止します。

Project作成者がOwnerになります。必要なMemberはProject設定のメンバー画面から招待し、招待先の利用者が参加を完了したことを確認します。

Project ID、Owner、参加済みMemberを記録します。Project外の利用者や以前のDemo ProjectのMemberが今回の参加者一覧に混じっていないことを確認します。

## Repository BindingとProject設定

Project設定のRepository欄に固定Sourceと基準Branch `main` が表示され、状態が稼働中であることを確認します。

対象ReleaseにWeb PR #19とControl Plane PR #117が含まれることを確認したうえで、Project設定のRepository登録フォームに固定SourceのURLと基準Branch `main` を入力します。登録後に再読み込みし、同じProject ID、Repository、基準Branchと稼働状態が表示されることを確認します。登録済みRepositoryが表示されない場合やRunnerから利用できない場合は先へ進みません。

Project設定の自動Commit、自動Push、Draft PR作成をすべてONにします。これはDemo Projectに適用するB-05 Revision 1の設定です。三項目の保存値を再読み込みして確認します。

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

Project作成、Member設定、Repository Binding、Map初期解析、必要なRemote Cleanupのいずれかが未完了ならRunを `PASS` にしません。未実行は `NOT_RUN`、途中で判定できない場合は `ERROR` とし、[Demo rehearsal記録](demo-rehearsal.md)とTest Case Registryの結果に反映します。

## 別端末で必要な入力

- 同一Release Candidate、Build、固定Source Commit
- 試験用環境とProject作成権限を持つ利用者
- OwnerとMemberの利用者、および招待を受け取れる経路
- Project作成UIを含むRelease Candidate
- 固定Sourceを参照できるRemote RepositoryとRepository Bindingの製品導線
- Projectに接続済みで初期解析に対応する `AVAILABLE` Runner
- 作成したBranch／Draft PRのCleanup対象を特定できるRun記録と、その操作に対する明示許可
- ProjectとArtifactの保持先、保持責任者、試験後の削除方針

Project作成UIとRepository登録UI/APIは `develop` にあります。対象Release Candidateへの反映と、Runnerが登録済みRepositoryを使えることを確認してください。接続先、認証方式、Runner登録手順、Project／Artifactの削除方法は、この手順で推測していません。運用者は、それぞれの製品導線とCleanup方針が決まるまでEnd-to-End Demoの受入を保留します。
