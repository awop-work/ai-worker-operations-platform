# review-reconnect-ordinary-ports-dec03t 実行Summary

- Task: review-reconnect-ordinary-ports-dec03t
- Worker: slot-2
- Attempt: 35909d5f-5454-469f-832d-35b233ffa110
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T06:50:16.387Z

## 実行結果

固定版の旧Reconcilerの主要な判断・ポート呼出しと、旧通常起動およびRustの明示的な再開経路を追跡した。通常サービスで接続されない依存関係と独立ライブラリの差を確認したが、許可された読取範囲だけでは再export契約の全列挙と委譲先のDB／HTTP保存結果を確定できない。

## 変更Path

- なし

## 検証

- git show / git grep 84ab9b8, f25d5bc: Runnerの指定範囲を固定コミットで読取専用調査。既存の未コミット差分は調査結果の根拠に使用していない。
- git show f25d5bc:docs/migrations/rust/2026-11-30-parity/ordinary-provider-and-wait-recovery.md: specリポジトリにはRunnerのコミットf25d5bcが存在しないため失敗。指定された比較資料は作業ツリーから読み、Runner固定版の実行証拠と区別した。

## Findings

- 報告（未検証）: 【観察・公開面】旧84ab9b8のsrc/recovery/reconnect-reconcile.ts:111,118,949-1234は契約の再export、createRunnerReconnectReconcilerと戻り値型を公開する。返却オブジェクトはreconnect、reconcile、retryCancelCleanup、confirmCancelCleanup、getCancelCleanupState、setAvailability、acceptResult、受領／Finalizerの許可判定・assert・状態getterを持つ。契約ファイル自体は指定読取範囲外のため、再exportされた名前の完全な一覧は未確認。
- 報告（未検証）: 【観察・通常接続】旧src/runtime/main.ts:719-729はingress.connect後にreconcileし、IDLEまたはRESUMED以外では通常サービスの処理に入らない。同:747-756はホストにreconnect／reconcileを渡し、呼出し後に保留Finalizer結果を再配送する。reconnectだけはCLI可用性も報告する。src/runtime/remote-cancel-production-host.ts:1646-1663の通常ラッパーが公開するのもこの2操作であり、cleanup再試行・確認やacceptResultの独立APIはここからは呼べない。指定runtime範囲の検索では、このハンドラーへの自動切断通知からの呼出しは確認できなかった。
- 報告（未検証）: 【観察・ローカル判断】旧reconnect-reconcile.ts:164-178,222-275,424-473は受領とFinalizerを閉じ、checkpointを検証する。空の場合もjournalの終端状態と外部Git通知完了、freshStateの空状態が必要で、失敗時はWAITINGを返し、設定されていればwaitingState.saveを試みる。:276-421はrunner・task・session・generation、worktree、旧実行停止、Git、journal、外部観測、新しい認可を順に照合し、成功時は候補と観測をRESUMEDに保持する。:1130-1150のacceptResultは保持中の新Execution・Session・generation以外を拒否する。
- 報告（未検証）: 【観察・外部操作と書込み】旧reconnect-reconcile.ts:496-724,729-946,966-973,1087-1128が要求する操作は、接続、旧プロセス停止確認、ローカルGit／journal／worktree読取、未確認外部操作の観測、Git操作結果の照合・報告、再開認可、WAITING保存、可用性PAUSED／AVAILABLE変更、キャンセル時のworktree取消・破棄対象記録、失敗記録である。実際のHTTPメソッド、DB更新、保存結果は注入ポートの委譲先に依存し、このファイルは直接DBやHTTPを実装しない。外部Git操作そのものを無条件に再実行しない。
- 報告（未検証）: 【観察・通常起動で到達できない処理】旧src/runtime/remote-cancel-production-host.ts:1218-1226,1333-1338の標準構成はcheckpoint、worktree、journal、freshStateとresumeを渡すが、resumeの既定値はundefinedを返す。localGit、executionStopper、remoteOperations、gitOperationReconcile、availability、waitingStateはこの構成に渡されない。したがって有効checkpointの通常再開はまず旧実行停止確認を通れず、仮にそこを補っても後続の観測や再開認可に不足が残る。キャンセル経路もavailability未設定ではPAUSEDへの変更に失敗する。これは独立Reconcilerに適切なポートを注入した場合の能力とは区別する。
- 報告（未検証）: 【観察・Rust通常経路】f25d5bc crates/awop-runner/src/runtime/task_cli.rs:244-405はmacOSの明示的な受領／再開でcheckpointを読み、対象・過去Executionを照合し、HTTPでタスク状態を読み、停止・Git・journalを検証してからRESUMEを送る。成功応答を認可と照合しローカル受領状態を保存、旧復旧状態をretireする。runtime/recovery_session.rs:89-127は送信前にresume operation IDを永続化し、同一要求の再送を可能にする。これらは旧の通常起動時の自動reconcileと同じ呼出し時点ではない。
- 報告（未検証）: 【観察・独立ライブラリ差】Rust recovery/reconnect.rs:150-170は空checkpointを直ちにIdleとする一方、旧reconnect-reconcile.ts:250-266はjournalとfreshStateを確認してからIDLEにする。Rustの通常受領側には別途runtime/execution.rs:105-122の空checkpoint・journal検査があるため、独立関数差だけを通常サービスの欠陥と断定できない。Rustの独立reconcileはObservations.allocate_executionでIDを取得するが、旧:700-727はClaim／Leaseに対応したexecutionResumeの応答を必要とする。Rust通常再開は別途RecoveryAuthorizationで応答を照合する。
- 報告（未検証）: 【既存実測との対応】specのdocs/migrations/rust/2026-11-30-parity/runner-registration.md:48-52は、接続候補と資格判断36条件、およびローカルHTTPS接続30条件で接続分類等の一致を記録する。これは接続処理の実測であり、checkpoint再開の全経路の実測ではない。functional-audit.md:143-145は再接続後の保存済み次担当者による再開拒否差を記録し、ordinary-provider-and-wait-recovery.md:27-37は停止証跡と待機リース再処理のHTTP／DB結果を記録する。これらは関連するControl Plane側の保存結果であり、旧Reconcilerの各ポートが通常起動から実行された証拠ではない。

## Follow-up

- 再exportの全名前と各ポートの実際のHTTP・DB操作を確定するには、旧84ab9b8のsrc/recovery/reconnect-reconcile-contract.tsおよび対応するtransport、execution、repository、Control Planeの委譲先と既存実測データへの読取範囲を指定する必要がある。
- 通常サービスの切断通知から再接続ハンドラーまでの到達性と、保存結果を各ポートに対応付けるには、対象の固定版の呼出元・実測資料を追加指定する必要がある。
