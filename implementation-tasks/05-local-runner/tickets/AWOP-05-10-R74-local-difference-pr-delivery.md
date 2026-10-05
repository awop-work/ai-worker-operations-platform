# AWOP-05-10-R74: 現在の全差分を統合してPRへ引き渡す

- 状態：IN_PROGRESS
- 所有Repository：spec
- Group Branch：coordination/runner-setup-copy-20261002
- Publication Branch：delivery/local-changes-20261005
- 優先度：P1
- 見積もり：4人日
- 対応要件：利用者の全差分PR依頼、既存R54–R73およびC19 R1/R2の要件
- 依存：AWOP-05-10-R74-P、AWOP-05-10-R74-W、AWOP-05-10-R74-R、AWOP-05-10-R74-C、AWOP-05-10-R74-S

## 目的

通常CheckoutとWorker成果の既存差分を欠落なく統合し、各RepositoryのPRへ届ける。ローカル生成物はgitignoreで除外する。

## 対象

- 現在の4 Runtimeと仕様Repositoryの全差分。既にRemoteへMerge済みの内容は再導入せず、最新baseも保持する。
- 共通Protocolの新契約をimmutable CommitでConsumerへ接続し、R71のCI用固定Runner入力を準備する。
- 生成物、ローカル設定、検証中間成果だけをgitignoreへ追加。tracked生成物は実体を保持して追跡を外す。製品Source、migration、正式Ticket、必要なTest/CIは残す。

## 対象外

新機能の追加、stg/prodへのDeploy、MainへのMerge、Force Push、アプリ署名・配布、実AIへの送信、開発DBの変更。

## 受け入れ条件

- [ ] 全差分のSnapshotと最新Remote baseを比較し、各Sourceの取り込み・既反映・生成物除外を説明できる。
- [ ] Runtimeの必要な回帰・型検査・Buildと専用DB Gateを確認し、Consumerの新Protocol/Runner入力は固定Commitで再現できる。
- [ ] Credential、Raw Log、ローカル絶対PathをCommitしない。5 RepositoryのPR URLとHead SHA・CI状態を確認する。

## 統合入力と権限

凍結済み入力は`acceptance-artifacts/pr-delivery-20261005/{control-plane,web,runner,protocol}/{ordinary,group}/snapshot.json`と`source/`。これはSource Snapshotであり進捗の正本ではない。Workerは通常Checkoutをread-onlyにし、この凍結入力とGit HEAD/baseを根拠に実行先へ統合する。Snapshot作成後の未知の変更は上書きしない。

利用者はPR作成とgitignore整理を明示的に依頼済み。Coordinatorが完成後のCommit・Push・PRを担当する。WorkerはCommit/Stage/Pushせず、local Git履歴やBranchを変更しない。既存R63/R67の未確認ACはこの統合作業だけでDONEにしない。

## Coordinator統合記録

- Protocol R74-P DONE。9つの凍結Source/Testを保持、型検査・Unit 117成功・package importを確認。最新origin/mainを通常Mergeし、Source parityを保持したCommitは`bf551f55de9784058ab1cfb4030791fc317d6617`。PRは https://github.com/awop-work/awop-protocol/pull/14 。Head一致、CI SUCCESS、MERGEABLEを確認済み。package実体は`acceptance-artifacts/pr-delivery-20261005/protocol/final/`。
- Web attempt-01は全59入力を統合し通常checkとnested451件成功。next-env生成物をWrite Scopeへ明記して回収。新Protocol固定SHAへの更新が未完了なので受け入れず、統合をやり直さない最小attempt-02をDispatch済み。
- RunnerとSpecの入力統合は進行中。Specでは最新MainとlocalのR54–R56のID衝突も整理する。
- Control PlaneのCIからprivate Runnerを取得するSecret `AWOP_RUNNER_DEPLOY_KEY`は現時点で未設定。キー内容は取得・送信せず利用者自身の設定を依頼した。CI設定を準備し、Local必須GateとRemote CI前提を区別する。

## PR進捗

Protocol PR #14（awop-work/awop-protocol）、固定SHA bf551f55de9784058ab1cfb4030791fc317d6617、CI成功。Web受入済み、履歴マージ後のSourceは検証済みb0b5e9fと完全一致、Head 63e633f。生成next-envは実体を残しGit追跡から除外。Spec統合受入済み。Runnerはunit705件中704成功・失敗0・任意署名1skip、native Build成功、synthetic CPU gate1件を調査中。CP統合は先行実施中、最終固定RunnerSHAを受入Gateとして保持。
