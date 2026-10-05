# AWOP-05-10-R74: 現在の全差分を統合してPRへ引き渡す

- 状態：DONE
- 所有Repository：spec
- Group Branch：coordination/runner-setup-copy-20261002
- Publication Branch：delivery/local-changes-20261005
- 優先度：P1
- 見積もり：4人日
- 対応要件：利用者の全差分PR依頼、既存R54–R73およびC19 R1/R2の要件
- 依存：AWOP-05-10-R74-P、AWOP-05-10-R74-W、AWOP-05-10-R74-R、AWOP-05-10-R74-C、AWOP-05-10-R74-S、AWOP-05-10-R74-RV

## 目的

通常CheckoutとWorker成果の既存差分を欠落なく統合し、各RepositoryのPRへ届ける。ローカル生成物はgitignoreで除外する。

## 対象

- 現在の4 Runtimeと仕様Repositoryの全差分。既にRemoteへMerge済みの内容は再導入せず、最新baseも保持する。
- 共通Protocolの新契約をimmutable CommitでConsumerへ接続し、R71のCI用固定Runner入力を準備する。
- 生成物、ローカル設定、検証中間成果だけをgitignoreへ追加。tracked生成物は実体を保持して追跡を外す。製品Source、migration、正式Ticket、必要なTest/CIは残す。

## 対象外

新機能の追加、stg/prodへのDeploy、MainへのMerge、Force Push、アプリ署名・配布、実AIへの送信、開発DBの変更。

## 受け入れ条件

- [x] 全差分のSnapshotと最新Remote baseを比較し、各Sourceの取り込み・既反映・生成物除外を説明できる。
- [x] Runtimeの必要な回帰・型検査・Buildと専用DB Gateを確認し、Consumerの新Protocol/Runner入力は固定Commitで再現できる。
- [x] Credential、Raw Log、ローカル絶対PathをCommitしない。5 RepositoryのPR URLとHead SHA・CI状態を確認する。

## 統合入力と権限

凍結済み入力は`acceptance-artifacts/pr-delivery-20261005/{control-plane,web,runner,protocol}/{ordinary,group}/snapshot.json`と`source/`。これはSource Snapshotであり進捗の正本ではない。Workerは通常Checkoutをread-onlyにし、この凍結入力とGit HEAD/baseを根拠に実行先へ統合する。Snapshot作成後の未知の変更は上書きしない。

利用者はPR作成とgitignore整理を明示的に依頼済み。Coordinatorが完成後のCommit・Push・PRを担当する。WorkerはCommit/Stage/Pushせず、local Git履歴やBranchを変更しない。既存R63/R67の未確認ACはこの統合作業だけでDONEにしない。

## Coordinator統合記録

Protocol、Web、Runner、Specを受入済み。凍結入力は各handoffのpath別manifestで取込・既反映・除外を確認。凍結後の通常Checkoutの追加pathも照合し、必要Sourceは既存PRへ含まれている。Webのnext-envは再生成対象として実体を残して追跡を除外。Runner version 0.1.31はR74-RVで同期し、必要なnested integration globは保持。

| Repository | PR | Head | CI確認 |
| --- | --- | --- | --- |
| Protocol | https://github.com/awop-work/awop-protocol/pull/14 | bf551f55de9784058ab1cfb4030791fc317d6617 | SUCCESS |
| Web | https://github.com/awop-work/awop-web/pull/37 | 63e633fa0c478a5a2e95377a8c2debc8f96da354 | SUCCESS |
| Runner | https://github.com/awop-work/awop-runner/pull/49 | 889ee8e605450dba3da8546855bdddf5645c6990 | SUCCESS（DMG detach一時失敗後、同Head再実行成功） |
| Spec | https://github.com/awop-work/ai-worker-operations-platform/pull/243 | 最終文書追補のHeadをPRで確認・ローカル受入artifactに保持 | Source統合CIはSUCCESS。文書追補後を確認する |
| Control Plane | https://github.com/awop-work/awop-control-plane/pull/132 | 9247e23459eb393e674fb3375adb306ad70de5a0 | check実行中。専用Runner取得Secret未設定を明示 |

Protocol Unit117、Web通常check/root60/nested451、Runner Unit705（704pass/0fail/任意署名1skip）・safe integration27/27・native/正規Buildを確認。Control Plane通常check1934（1724pass/0fail/DB等210skip）はDB成功と区別する。統合後の専用DBはintake31、Web質問7、availability10、authentication1、ownership9、baseline1、analysis setup1、CLI intake1が全件成功・skip0。C14会話配信5件も成功し、必須DBは合計66件・0fail/0skip。

private RunnerをCIで読むSecret `AWOP_RUNNER_DEPLOY_KEY`は未設定。キー内容は取得・送信せず利用者自身の設定を依頼済み。Local必須GateとRemote CIの外部前提を区別し、未確認CIを成功と主張しない。Merge・Deploy・署名配布・実AI診断は実施しない。

Control Planeは受入Source d945c73とdevelop履歴Merge後9247e23の全tree一致を確認。検証済みの内容を変更せず、5 Repositoryに全差分をPush・PR作成済み。末尾空行だけの整理はdiff checkとchecksumを更新した。CIの外部設定前提は残事項として明示しており、PR deliveryの完了とは区別する。R63/R67の未確認ACは引き続きIN_PROGRESS。
