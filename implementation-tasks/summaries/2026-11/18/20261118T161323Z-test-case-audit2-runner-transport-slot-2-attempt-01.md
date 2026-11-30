# test-case-audit2-runner-transport 実行Summary

- Task: test-case-audit2-runner-transport
- Worker: slot-2
- Attempt: 42758b79-2e66-4d70-8728-ea7817c4d097
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T16:13:23.043Z

## 実行結果

固定コミット8b19f239580201c5b686fb65d7850c9439cbde6fの指定25宣言を読み取り専用で判定した。22件は残し、3件は指定した観測を既存ケースへ移した後に削除可能と判断した。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|75|残す|不正なHTTP設定を受け入れると認証や通信を開始できず、後続設定の参照順も変わる|src/transport/task-transport-http.ts:969: 固定コミットのテスト本体と設定検証を照合
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|94|統合後削除可|Heartbeatの409・503後に同じチャネルが再送可能である必要がある。141行のSession通知ケースにチャネルのエラーコードと成功する次回送信を追加する|tests/unit/awop-05-11-c2-task-transport.test.ts:141、src/transport/task-transport-http.ts:293、src/transport/task-transport-http.ts:1110: 代替先には現状、次回送信の成功とチャネルの返却コードの両方がない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|112|統合後削除可|Heartbeatの認証失敗・明示stale後はチャネルを閉じ、以後の送信を拒否する必要がある。141行へ401の明示エラーと409 stale、返却コードと再送拒否を追加する|tests/unit/awop-05-11-c2-task-transport.test.ts:141、src/transport/task-transport-http.ts:293、src/transport/task-transport-http.ts:1144: 141行はSession失効を観測するが、409 staleと閉鎖後のチャネル返却値を直接検証しない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|121|統合後削除可|一時的なHeartbeat 503後に同じSession IDで送信を再開できなければ不要な再接続や停止につながる。141行の503ケースに失敗後の成功送信とID保持を追加する|tests/unit/awop-05-11-c2-task-transport.test.ts:141、src/transport/transport-session.ts:232: 141行は失敗時のSession保持を検証するが、その後の成功送信は検証しない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|141|残す|Heartbeatの認証・staleと一時障害を誤分類するとSession変更通知や再接続判断が誤り、応答本文がエラーに漏れる可能性もある|src/transport/task-transport-http.ts:293、src/transport/transport-session.ts:232、tests/unit/awop-05-11-c2-task-transport.test.ts:94: HTTPチャネルを実Sessionに接続した通知と秘匿を確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|168|残す|チャネルが想定外例外を投げた際に例外フィールドを読んで安全な一時障害と誤認すると、信頼できないSessionを保持する|src/transport/transport-session.ts:232、tests/unit/awop-05-11-c2-task-transport.test.ts:141: 141行はHTTPの構造化失敗であり、例外を投げる別境界
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|187|残す|Credential取得中の初期解析進捗とClaim認証失敗が競合すると、失効Sessionの進捗を送る可能性がある|src/transport/task-transport-http.ts:1070、src/transport/task-transport-http.ts:1283、src/transport/task-transport-http.ts:1309: Claimと初期解析進捗の異なるエンドポイント間の送信前フェンスを確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|223|残す|Claimの一時的な503で再接続すると不要なSession切替を起こし、ポーリング継続を妨げる|src/transport/task-transport-http.ts:927、tests/unit/awop-05-11-c2-task-transport.test.ts:360: 360行は認証・stale時に再接続する逆の経路
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|249|残す|Claimの認証、stale、409、再試行可能HTTPを誤分類すると失効Sessionの再利用や不要な停止を招く|src/transport/task-transport-http.ts:293、src/transport/task-transport-http.ts:1283、tests/unit/awop-05-11-c2-task-transport.test.ts:141: 141行のHeartbeatと異なりClaimの返却コードと後続Claimを検証
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|275|残す|壊れたClaim応答ではチャネルを維持し、Credential取得失敗では閉じる必要がある。逆にすると復旧不能か失効認証の再利用になる|src/transport/task-transport-http.ts:1070、src/transport/task-transport-http.ts:1283、src/transport/task-transport-http.ts:1287: 応答解析失敗とローカルCredential失敗の異なる境界を比較
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|300|残す|Claim停止時に呼出元のAbortSignalがHTTPへ伝わらないと終了処理が滞り、停止後にチャネルまで無効化すると復帰を妨げる|src/transport/task-transport-http.ts:1061、src/transport/task-transport-http.ts:1275、tests/unit/awop-05-11-c2-task-transport.test.ts:333: 333行は呼出元キャンセルではなく内部タイムアウト
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|333|残す|Claim HTTPが応答しないとき内部タイムアウトが中断されなければポーリングが停止し、Sessionを閉じると不要な再接続になる|src/transport/task-transport-http.ts:1080、src/transport/task-transport-http.ts:1283: 内部タイマーによるAbortと同一チャネルでの次回Claimを確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|360|残す|認証失敗、stale応答、旧SessionのCommand、閉鎖チャネルでは再接続しなければ新しい有効SessionでClaimできない|src/transport/task-transport-http.ts:903、src/transport/task-transport-http.ts:927、src/transport/task-transport-http.ts:1293、requirements/12-acceptance-scenarios.md:93: 異なる失効契機を実HTTPクライアントとClaimループで確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|416|残す|v1接続・Claim・Resultの宛先やBearer配置が壊れると実運用が通信不能になり、Credentialやローカルパスを本文へ漏らす危険がある|src/transport/task-transport-http.ts:1077、src/transport/task-transport-http.ts:1205、src/runtime/remote-cancel-production-host.ts:1985: 1036行はSession経由の到達を確認するがAuthorizationと本文秘匿を検証しない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|506|残す|Lease更新時のRepository IDが認可からv1 Heartbeatのwireへ引き継がれないと対象Repositoryの更新が拒否または誤関連付けされる|src/transport/transport-session.ts:673、src/transport/task-transport-http.ts:423、requirements/12-acceptance-scenarios.md:87: Idle HeartbeatとTask付きLeaseのID差を実SessionからHTTP本文まで確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|628|残す|禁止されたResult payloadがHTTPへ出ると秘密値が漏れる。旧SessionのClaim応答も拒否する|src/transport/task-transport-http.ts:381、src/transport/task-transport-http.ts:1293、tests/unit/awop-05-11-c2-task-transport.test.ts:694: stale Session部分は694行と重なるが、禁止payloadの送信前拒否は別の観測
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|694|残す|ClaimされたCommandのSession ID、Runner ID、restore generationが現Sessionと異なる場合、処理を続行すると旧世代または別Runnerの操作を実行し得る|src/transport/task-transport-http.ts:1293、requirements/12-acceptance-scenarios.md:227、tests/unit/awop-05-11-c2-task-transport.test.ts:628: 628行はSession IDのみで、Runner ID・generationと閉鎖後の再Claimを検証しない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|721|残す|Result送信のネットワークタイムアウト後にチャネルを閉じると、同じ認証Sessionでの再送ができなくなる|src/transport/task-transport-http.ts:1080、src/transport/task-transport-http.ts:1144、tests/unit/awop-05-11-c2-task-transport.test.ts:333: 333行はClaim側でありResult送信チャネルを通らない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|772|残す|Artifact送信後の応答消失を未送信と誤認すると、再試行・再接続・scanner切替で重複保存し得る。送信前Credential失敗は別扱いが必要|src/transport/task-transport-http.ts:1057、src/transport/transport-session.ts:738、requirements/12-acceptance-scenarios.md:313: Task付きと初期解析のtaskless送信、操作・内容・scope ID変更を含む複数の不確実性経路を確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|909|残す|送信開始後にチャネルを閉じたArtifactは配送済みか不明であり、未送信扱いなら重複送信を招く|src/transport/task-transport-http.ts:1080、src/transport/task-transport-http.ts:1103、src/transport/task-transport-http.ts:1150、tests/unit/awop-05-11-c2-task-transport.test.ts:772: 772行のタイムアウト・HTTP失敗と異なりチャネルcloseによる実行中Abortを確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|944|残す|v1 ClaimのCommand正規化やreviewSnapshot制約、Resultの操作ID引継ぎが壊れると誤ったCommandを実行または結果を関連付ける|src/transport/task-transport-http.ts:519、src/transport/task-transport-http.ts:737、src/transport/task-transport-http.ts:934: 1036行は通常CommandのSession経由配送でありSnapshotの受理・拒否を検証しない。このケース自体は複数回の安定Result再送を検証していない
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|1036|残す|HTTP Claim、実RunnerTransportSessionの受信認可、Result送信の配線が切れると個々のコンポーネントが正常でもTaskを完了通知できない|src/transport/task-transport-http.ts:934、src/runtime/remote-cancel-production-host.ts:1721、tests/unit/awop-05-11-c2-task-transport.test.ts:944: 944行はSessionを模したtransportであり、実Session経由の配線が異なる
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|1154|残す|Result送信の401でSessionを失効・復旧し、503では維持する必要がある。誤ると結果通知後の復旧または稼働継続が阻害される|src/transport/task-transport-http.ts:942、src/transport/task-transport-http.ts:946、src/transport/transport-session.ts:232: Heartbeatの141行やClaimの360行とはResult送信後のループ経路が異なる
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|1201|残す|別HTTPクライアントが確立したSessionや偽造bindingでClaimループを作ると、接続とClaimの所有関係が崩れる|src/transport/task-transport-http.ts:1164、src/transport/task-transport-http.ts:868、src/runtime/remote-cancel-production-host.ts:1721: 同一Session IDでもクライアント所有権を検査し、binding検証と不正handlerも確認
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|1300|残す|v1 ClaimのCancelの2形式を正規化できないと停止できず、曖昧な形式や余分なフィールドを受け入れると意図しないCommandを実行し得る|src/transport/task-transport-http.ts:533、src/transport/task-transport-http.ts:934、requirements/12-acceptance-scenarios.md:97: 通常実行Commandと異なるCancelの受理・拒否とingress形式を確認

## Findings

- 報告（未検証）: 判定の対象は宣言単位であり、統合後削除可の3件は、指定した追加検証が代替先に入ることを条件とする。
- 報告（未検証）: 本番HostはHTTPクライアントとClaimループを組み立てる（src/runtime/remote-cancel-production-host.ts:1721、src/runtime/remote-cancel-production-host.ts:1985）。各テストはモックHTTPを使用し、実Control Planeとの相互運用を証明するものではない。
- 報告（未検証）: 実行・編集は依頼の制約により行っていない。package.json:15と.github/workflows/ci.yml:75はUnit Testの実行設定を示すが、今回の検証結果ではない。

## Follow-up

- なし
