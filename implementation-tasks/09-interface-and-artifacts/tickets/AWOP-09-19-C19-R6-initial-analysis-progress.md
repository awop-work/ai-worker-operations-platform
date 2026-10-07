# AWOP-09-19-C19-R6: 初期分析の開始・進捗・結果受領を区別する

- 状態：DONE
- 優先度：P1
- 見積もり：6人日（子4件、統合受入を含む）
- 対応要件：`requirements/08-maps.md` §13.12、`requirements/09-interface-and-artifacts.md` §14.3・15.1、本Ticketの利用者依頼と設計
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C25、AWOP-09-19-C26、AWOP-09-19-C27、AWOP-09-19-C33、AWOP-09-19-C19-R1、AWOP-09-19-C19-R2
- Group：initial-analysis-progress-20261006
- Group Branch：coordination/initial-analysis-progress-20261006
- Integration target：仕様・Protocol・Runnerはmain、Control Plane・Webはdevelop。Mergeは依頼範囲外。
- 設計決定者：利用者。2026-10-06に本設計と10秒／60秒／5秒の初期値を承認済み。

## 目的

初期分析について、受付だけの状態とRunnerで処理している状態を区別し、結果が返らない場合も利用者が最後に確認できた段階と時刻を把握できるようにする。

## 利用者依頼と調査事実

利用者は、ページ移動後も初期分析の状態を確認し、処理中か停止中かを判断するための情報を求めた。正式Ticket化と修正実装を依頼済み。Commit・Push・PR作成は依頼範囲に含めない。

現在のAnalysisBindingのACTIVEは要求の有効性を表す。runnerDelegationStateのACCEPTEDも解析開始の証拠ではない。Runnerは解析後にまとめてDraftを送信する。BindingのclaimedAtは途中工程の記録ではないため、空値やDraft件数だけでRunner未受領・解析停止を断定できない。

既存RunnerのGeneric AnalyzerはGit TreeからFileとDirectoryを読み、変更案を作る。工程ごとの永続進捗は送っていない。開始条件、解析結果、Draft承認、Map確定を混同しない。

## 対象

- [x] Runnerから現在の初期分析Bindingに対応する開始・処理段階・定期報告・安全な失敗情報を送る。
- [x] Control Planeで認可、Session、Restore Generation、Binding、順序を照合し、最後に確認した状態を永続化する。
- [x] 同じRepositoryとBindingの状態を既存Browser読取経路に追加し、Webで段階と時刻を表示する。
- [x] 結果受領と報告途絶を区別し、ページ移動・再読込後も同じ記録を表示する。

## 対象外

- 解析結果の分割保存、部分Draftの承認、進捗率、残り時間予測。
- Analyzerの解析能力の追加、AIによる意味解析、TaskやExecutionの状態変更。
- 自動再解析・自動再開・Runner再起動・既存実分析の取消や再実行。
- 開発DBへのMigration適用、署名・公証・配布、外部接続、Commit・Push・Merge・Deploy。
- 会話の仕様案保存失敗、ローカルProxyのECONNRESET原因調査。

## 設計

### 実行状態と要求状態を分ける

AnalysisBindingの既存状態・有効期限は維持する。進捗はBindingに従属する補助記録として管理する。受付済みはControl Planeが要求を保存した段階、解析中はRunnerから開始報告を受け取った段階とする。ACTIVEだけを解析中へ読み替えない。

Runnerの段階はRepository確認、Git構成解析、結果送信とし、既存処理の直前・直後で報告する。Repository確認とGit構成解析は画面では解析中として段階を併記できる。完了はControl Planeが対象BindingのDraftを保存した事実から表示し、「下書き確認待ち」とする。Runnerが送信完了を主張しただけでMap確定やDraft保存済みとしない。

### 進捗報告の契約

初期分析専用の認証済み報告経路をProtocolに追加する。Project、Repository、AnalysisBinding、Runner、Session、Restore Generation、単調増加する報告順序、段階を持つ。Raw Log、ソース本文、秘密値、自由記述の例外メッセージは送らない。失敗理由は既存の安全なReason Codeへ限定する。

同一Binding・同一順序・同一内容の再送は冪等に扱う。同じ順序の異内容、古い順序、終了後の状態退行、別Project、別Runner、失効Session、古いRestore Generationは拒否する。新しいBindingへ古い報告を持ち越さない。

### 永続化と更新時刻

最新の段階、開始を受領した時刻、最終報告の受領時刻、報告順序、安全な失敗理由を保持する。必要な最小のSchema変更を既存AnalysisBindingの所有境界に追加する。時刻はControl Planeが採番し、RunnerのClockだけで報告の新しさを判断しない。

旧レコードの進捗値は未確認のままとし、ACTIVEから開始済みを捏造しない。必要なMigrationはForward Migrationにし、既存BindingとDraftを保持する。

### 報告途絶と画面

Runnerは処理中に10秒間隔を目安として定期報告する。同期Git処理がEvent Loopを占有して定期報告を止めないよう、Analyzerの境界と処理中報告を検証する。応答待ち・通信失敗・再送でも分析やDraftの書込みを重複させない。

最終報告から60秒以上経過した場合は「進捗を確認できません」と最終確認段階・時刻を表示する。この値は本Ticketの提案する初期値であり、既存の停止判定ではない。報告途絶だけで失敗・完了・解析停止へ遷移させない。新しい正当な報告が届けば警告を解除する。Runnerの明示失敗、要求の期限切れ、下書き確認待ちは区別する。

Webは実行状態と最後に確認した情報を表示する。初期分析が進行中のときだけ既存の読取経路から5秒間隔を目安に状態を再取得する。Repository切替、ページ離脱で購読を解除し、遅れた応答が別Repositoryの表示を上書きしない。Browserの離脱は解析停止を要求しない。

### 実装順

PでProtocolを固定した後、CとRを非重複Scopeで進める。WはCのBrowser読取契約が固定した後に進める。親の受入でProtocol・Runner・Control Plane・Webの往復を確認する。各所有Repositoryの専用Group Branchで作業し、現在の未Commit差分を基準入力として保護する。

公開依存の固定SHAとローカル検証用依存の区別を保持する。外部接続やProtocol公開はこのTicketだけで許可しない。ローカルのProtocol Buildを使った検証と、公開済み固定依存を使う検証をEvidenceで区別する。

## 子Ticket

- [P](./AWOP-09-19-C19-R6-P-analysis-progress-protocol.md)：Protocol、0.8人日。
- [C](./AWOP-09-19-C19-R6-C-analysis-progress-control.md)：Control Plane、2人日。P後。
- [R](./AWOP-09-19-C19-R6-R-analysis-progress-runner.md)：Runner、1.5人日。P後。
- [W](./AWOP-09-19-C19-R6-W-analysis-progress-web.md)：Web、1.2人日。Cの読取契約後。
- 親の統合受入：0.5人日。

## 受け入れ条件

- [x] 受付済みとRunnerから開始報告を受領した解析中を区別する。開始報告のない旧Bindingを解析中と表示しない。
- [x] 最後に確認した段階・開始時刻・最終報告時刻を同じRepositoryの画面で確認できる。
- [x] 下書き確認待ちは実Draft保存を根拠とし、Map確定やTask完了と混同しない。
- [x] 明示失敗・要求期限切れ・報告途絶を区別する。途絶だけで失敗や停止を断定しない。
- [x] ページ移動・再読込後に記録を復元でき、Browser離脱はRunner解析を取り消さない。
- [x] 正当な再送は冪等で、古い報告、終了後の退行、Project越境、Runner／Session／Generationの不一致は拒否する。
- [x] 既存未Commit差分、解析開始の本人認可、Binding認可、Draft検証、期限、Map承認を保持する。Raw Log・ソース本文・秘密値を送信しない。
- [x] 必須局所Test、DB認可・順序・競合Test、画面interaction、統合往復のEvidenceを確認する。未配布のSourceを実環境の進捗確認済みと扱わない。

## 検証

- [x] Protocolの正常・不正値・再送Identity、Runnerの開始／定期報告／結果送信／安全停止を対象Testで検証する。
- [x] 専用awop_testの隔離Schemaで状態永続化、認可、旧Session、順序、重複・競合、旧Dataを検証する。awop_devを変更しない。
- [x] Webの受付・解析・送信・Draft・失敗・期限・未確認・報告途絶、対象切替と遅延応答を検証する。
- [x] 所有Repositoryの型検査、変更PathのLint、必要なBuildと対象回帰を実行する。同一Snapshotの成功済み全体検証は繰り返さない。
- [x] TicketのID・リンク・依存・Write Scopeを実parserで確認し、git diff --checkを実行する。

## 設計レビューと実装の開始条件

10秒の定期報告、60秒の報告途絶表示、5秒の画面再取得は利用者確認済み。仕様案・実装計画は正式Ticketを正本とし、同じ内容の別計画書やTask JSONを追加しない。既存AWOP手順の固定Workerへ正式子Ticketを割り当て、Coordinatorが差分と必要Evidenceを回収・受入する。Commit・Pushは行わない。

## Scope引継ぎ記録

2026-10-06: Pを型検査・Build・対象Testと実差分の確認後に受入。R77-C／Rの完了attemptはREVIEWの書込予約だけが残っていたため、追加修正を起動せず、既存Reportと正式TicketのIN_PROGRESSを保持して予約を解放した。R77のACを本Ticketの受入で完了扱いにはしない。C／Rの開始時差分を基準入力とし、R77等の既存Sourceを保持する。

## 統合受入Evidence

2026-10-06: P／C／R／Wを最終Sourceと対象Evidenceから受け入れた。変更はGroup Branchの各作業先に未Commitで保持する。

- Protocolの型検査・Buildと全121Testが成功。Runnerの型検査・Native Buildと対象44Testが成功。
- Control PlaneのPrisma Schema検証、正規型検査・Test Build、最終27局所Test、変更PathのLintとNext.js Buildが成功。
- 専用awop_testのowned Schemaで全Migrationと進捗の認可・順序・同一/異内容再送・競合・旧Data・実Draft・期限・失敗を確認。実SAFE_STOPPED結果受領後のBrowser再読取も含め、2Test成功、失敗/skip0。作成したSchemaだけをcleanupした。
- Webの型検査・Lint、表示/操作26Test、関連17TestとNext.js Buildが成功。統合で判明した期限切れ・再開始可能な表示を補正し、最終12render Testが成功。変更されていないinteraction/Build経路の成功Evidenceは保持した。
- Cの実Projectionが生成する6状態をWの実parserへ渡し、契約接続と60秒境界を確認。Runnerの実HTTP送信とProtocol parser、Cの実TransportからDBとBrowser読取までのEvidenceを接続した。実アプリ環境の再解析やinstalled Runner稼働を伴う往復とは区別する。
- 独立した読み取り専用レビューのP1（SAFE_STOPPEDによるBinding無効化で失敗記録を隠す問題）を再現・修正。現在の認可・Snapshot内でFAILEDだけを保持し、Repository取消時の非表示・報告拒否も実DBで確認した。再レビューで重大な未解決指摘なし。
- WorkerとCoordinatorで変更Fileの責務・不要コードを確認。既存Lifecycle、select/projection、Hook/parserへ局所化し、Progress保存だけを専用Moduleに置いた。不要Layerや同じACの重複計画を追加していない。
- 対象外の既存差分はRunner9fileとWeb1fileが開始時patchに完全一致。共有HostのCLI readiness変更とWebのAI利用量削除・数値Version修正も保持した。

### 未反映の境界

今回の検証は作業先node_modulesに局所Protocol Buildを反映して実施した。公開固定SHAとlockfileは変更していない。Protocolの公開と依存SHA更新、開発DBへのMigration適用、Runner配布・更新と実アプリへの反映は今回の対象外であり、未実施。既存の実分析を再開始・取消していない。Commit・Push・PR・Merge・Deployも行っていない。

## 追加依頼によるローカル画面への反映

2026-10-06の利用者「だしてください」により、Web／Control Planeと進捗表示に必要なローカルDB適用を追加で実施。通常Checkoutの既存差分とHeadを確認し、変更前Fileを `acceptance-artifacts/initial-analysis-progress-local/rollback/` に保持して受入済み14／5Fileを反映した。Control Planeの作業先Protocol生成物を通常node_modulesにも局所反映した。公開SHAとlockfileは変更していない。

awop_devの未適用MigrationがR6だけであることを確認し、3Nullable Columnを追加するForward Migrationを適用。既存AnalysisBinding／Draftは変更していない。Prisma Clientを生成し、Control Planeだけを再起動。古いNext.js Cacheは削除せず退避した。実ブラウザーの対象Projectの構成画面で、受付済み・最終確認段階・開始時刻・最終報告時刻・期限・報告未確認の表示を確認した。旧案内文も受付済みと矛盾しない文言へ局所修正した。

Runnerの配布・更新、Protocol公開、Commit／Pushと実分析の再開始は引き続き未実施。以前の途中報告は補完せず、記録のない時刻を未設定として表示する。

## ダウンロード配布の追加受入

利用者の追加依頼で [R6-D](./AWOP-09-19-C19-R6-D-runner-download-update.md) を実施し、進捗報告を含む0.1.35の配布を完了。0.1.34の既存修正を保持したSource、44局所Test、型検査・Native Build、署名・Apple公証・official DMG検証を受入済み。ローカルダウンロードとrelease metadataを0.1.35へ更新し、実URLからの取得・SHA-256一致と導入画面のリンクを確認した。以前の「Runner配布未実施」はこの追加依頼により解消。Installed Appの更新・実分析の再開始、Protocolの外部公開とGitHub送信は行っていない。

## 配布後の受信契約の追補（2026-10-06）

利用者の実要求で、Serverのcommand envelopeにcommandIdがなくRunnerのgeneric Transport検証で拒否すること、Serverが送るrepositoryRunnerBindingIdをRunnerのscope allowlistが許可しないことを再現した。これにより開始・進捗報告に到達せず、受付済みが残った。利用者は修正を依頼した。

ServerにBindingごとに安定したcommandIdを追加し、RunnerはscopeのrepositoryRunnerBindingIdをpayloadと必須照合する。DraftとResultの返信scopeにも同じIDを付ける。型検査、欠陥を再現する回帰Test、配布compileを使うServer→Runner→Draft/Result→Serverの往復検証を行う。旧要求の期限延長や分析の再実行は行わない。

0.1.36の署名・公証、ダウンロードと常駐RunnerおよびApplicationsのAppの更新が成功した。その再起動検証で、Codexが認証済みでも配布版がcached availabilityをUNKNOWNのまま報告する既存R3問題を確認した。既存R3のinspectと起動時報告を含めた最終候補0.1.37は関連55件、往復1件、全Unit734件成功（失敗0、署名済み使い捨てAppを必要とする1件skip）、未署名配布物の公式検証が成功している。

Evidenceは `acceptance-artifacts/AWOP-09-19-C19-R6-F/ACCEPTANCE.md` に保持する。利用者の明示許可を得て0.1.37の署名・Apple公証・stapleとApp / 実DMGの公式検証を完了し、ダウンロード・常駐Runner・ApplicationsのAppを0.1.37へ更新した。公開HTTPSから取得したDMGのchecksum一致と、現在の登録先でRunner接続およびCodex AVAILABLEを確認した。現在の実要求は期限切れであり、画面上も期限切れへ更新した。新規解析要求・再実行は未実施。Commit、Push、PR作成は行っていない。
