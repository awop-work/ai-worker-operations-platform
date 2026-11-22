# test-case-audit2-runner-transport-observability-and-state 実行Summary

- Task: test-case-audit2-runner-transport-observability-and-state
- Worker: slot-1
- Attempt: 79ebba3f-295b-4f4f-9861-5aca35201fb1
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:53:30.619Z

## 実行結果

固定コミットの指定28宣言を判定した。製品経路と代替テストを照合した結果、4宣言は削除可能、24宣言は維持を推奨する。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|132|削除可|認証済みIDの投影、限定されたキーと不変性を確認するが、同じIngressとJournalを通る統合テストが同じ観測を保持する|tests/integration/awop-01-06-prop-correlation-runner.test.ts:65,82,89,97; src/execution/runner-task-ingress.ts:387: 照合済み
- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|165|残す|同一Operation IDで異なるTaskが再到着すると、メモリ上の実行を別Taskに誤帰属させる恐れがある|src/execution/runner-task-ingress.ts:272,283; tests/unit/awop-01-06-prop-correlation-runner.test.ts:176: 照合済み
- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|186|残す|永続Journalに異なるTaskの同一Operationがある場合、投影や実行を許すと再起動後の識別と再実行安全性が壊れる|src/execution/runner-task-ingress.ts:429,454; tests/unit/awop-01-06-prop-correlation-runner.test.ts:189,213: 照合済み
- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|220|残す|Browser requestIdがコマンドpayloadに混入した場合、境界で拒否できなければ別の識別子をRunner処理へ持ち込む|src/execution/runner-task-ingress-parsing.ts:572; tests/unit/awop-01-06-prop-correlation-runner.test.ts:220,247: 照合済み
- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|254|残す|古いSessionのコマンドを投影すると現在のCLI Task進捗を誤帰属させる|src/execution/runner-task-ingress.ts:898; src/runtime/remote-cancel-production-host.ts:1308; tests/unit/awop-01-06-prop-correlation-runner.test.ts:254: 照合済み
- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|266|残す|Journal例外がtransport例外を偽装した場合、分類を信頼すると誤ったSession障害として扱われる|src/execution/runner-task-ingress.ts:426,447; tests/unit/awop-01-06-prop-correlation-runner.test.ts:266: 照合済み
- CASE|tests/unit/awop-01-06-prop-correlation-runner.test.ts|282|残す|進捗投影先が失敗した場合、その失敗が受付結果を変えると既にJournalへ記録された操作の扱いが不安定になる|src/execution/runner-task-ingress.ts:404,410,429; tests/unit/awop-01-06-prop-correlation-runner.test.ts:282: 照合済み
- CASE|tests/integration/awop-01-06-prop-correlation-runner.test.ts|22|残す|実Sessionと永続Journalを通したID投影が壊れるとCLI進捗を誤帰属し得る。限定キーとResultへのID非混入も観測する|tests/integration/awop-01-06-prop-correlation-runner.test.ts:65,79,89; src/runtime/remote-cancel-production-host.ts:1308: 照合済み
- CASE|tests/integration/awop-01-06-prop-local-loopback.test.ts|17|削除可|同じSession・Ingress・Journal経路で合成IDの投影を確認する。correlation統合テストは同じキー、不変性、ResultへのID非混入を確認し、固定fixture固有の値は製品挙動ではない|tests/integration/awop-01-06-prop-correlation-runner.test.ts:65,79,89; tests/fixtures/awop-01-06-prop-local-loopback/index.ts:11,26: 照合済み
- CASE|tests/unit/awop-01-06-prop-local-loopback.test.ts|9|削除可|テスト専用fixtureの生成形状だけを検査し、製品入口を実行しない。製品経路のID投影はcorrelation統合テストで観測する|tests/fixtures/awop-01-06-prop-local-loopback/index.ts:22,26; tests/integration/awop-01-06-prop-correlation-runner.test.ts:65,79: 照合済み
- CASE|tests/transport/http-status.test.ts|5|残す|400番台の通常拒否と408・425・429の再試行可能な失敗を誤分類すると、送信や再接続の判断が変わる。近接するTask transportテストには400と499の境界がない|src/transport/http-status.ts:2; src/transport/task-transport-http.ts:293; src/transport/conversation-transport-http.ts:282; tests/unit/awop-05-11-c2-task-transport.test.ts:242: 照合済み
- CASE|tests/transport/http-status.test.ts|14|削除可|読み取りごとにstatusが変化するgetterの回数だけを検査する。実際の両呼び出し元は数値statusをコピーして渡すため、この短絡順序の変化は実運用のHTTP分類に影響しない|src/transport/http-status.ts:2; src/transport/task-transport-http.ts:293,300; src/transport/conversation-transport-http.ts:282,289: 照合済み
- CASE|tests/integration/awop-05-11-c2-task-transport.test.ts|94|残す|HTTPS上のclaim・heartbeat・result・切断後再接続が壊れるとTask受領や結果配送が失敗する。旧channel拒否も確認する|tests/integration/awop-05-11-c2-task-transport.test.ts:187,227,260,262,267; src/transport/task-transport-http.ts:306: 照合済み
- CASE|tests/integration/awop-05-11-c2-task-transport.test.ts|278|残す|installed構成のArtifact送信前検査が外れると危険な内容や不正な分析要求がHTTPS経路へ渡る|tests/integration/awop-05-11-c2-task-transport.test.ts:426,468,477,514,532; src/transport/transport-session.ts:624: 照合済み
- CASE|tests/integration/awop-05-11-c2-task-transport.test.ts|544|残す|installed構成でTask ResultとRemote Cancelが異なるSessionを使うと、結果と取消の整合やSession認証が壊れる|tests/integration/awop-05-11-c2-task-transport.test.ts:703,714; src/runtime/remote-cancel-production-host.ts:2114: 照合済み
- CASE|tests/unit/awop-09-21-c12/transport.test.ts|19|残す|CLI availabilityの送信時に現SessionやRunner識別子、scopeのないenvelopeが壊れると状態が誤帰属する。HTTP統合テストは別途手組みしたmessageをchannelへ送る|src/transport/transport-session.ts:635; tests/integration/awop-09-21-c12/cli-availability-report.test.ts:66,89; tests/unit/awop-09-21-c12/transport.test.ts:19: 照合済み
- CASE|tests/unit/awop-09-21-c12/transport.test.ts|44|残す|再接続後に旧Sessionでavailabilityを送ると古いCLI状態が現在の状態を上書きし得る|src/transport/transport-session.ts:635,640; tests/unit/awop-09-21-c12/transport.test.ts:44: 照合済み
- CASE|tests/unit/awop-09-21-c12/transport.test.ts|57|残す|重複clientを含む不正availabilityを送信すると受信側の状態が曖昧になる。channel送信前に拒否されることを確認する|src/transport/transport-session.ts:642,646; tests/unit/awop-09-21-c12/transport.test.ts:57: 照合済み
- CASE|tests/unit/awop-09-22-d0-runner-worker-events.test.ts|11|残す|正しい部分結果や判断要求の解析が壊れるとWorker進捗または利用者判断を受け取れず処理が停止する|src/execution/task-execution-worker-events.ts:180,190,203; src/execution/task-execution.ts:202: 照合済み
- CASE|tests/unit/awop-09-22-d0-runner-worker-events.test.ts|42|残す|raw出力、ローカルpath、credentialを示す内容をWorker eventとして受け入れると通知経路への情報流出につながる|src/execution/task-execution-worker-events.ts:179,194,203; src/execution/task-execution.ts:202,225: 照合済み
- CASE|tests/unit/awop-09-22-d0-runner-worker-events.test.ts|61|残す|外部から作ったsinkをTask入力に受け入れるとRunner所有境界を迂回でき、信頼された進捗配送を差し替えられる|src/execution/task-execution-worker-events.ts:213,228; src/execution/runner-task-ingress.ts:717; tests/unit/awop-09-22-d0-runner-worker-events.test.ts:61: 照合済み
- CASE|tests/integration/awop-09-21-c12/cli-availability-report.test.ts|32|残す|HTTP送信時のavailability envelopeや認証、bodyの秘密情報除外が壊れると状態同期や情報保護に影響する。unitのSessionテストは実HTTP serializerを通らない|src/transport/task-transport-http.ts:404,408; tests/integration/awop-09-21-c12/cli-availability-report.test.ts:89,92,100: 照合済み
- CASE|tests/integration/awop-09-21-c12/cli-availability-report.test.ts|107|残す|installed構成のCLI認証検査、重複抑止、再接続時の再報告、認証喪失後の更新が壊れると利用可能性が古いままになる|src/runtime/remote-cancel-production-host.ts:1304; src/runtime/main.ts:732,750,765; tests/integration/awop-09-21-c12/cli-availability-report.test.ts:159,170,173,192: 照合済み
- CASE|tests/integration/cli-task-coordinator-state-process.test.ts|64|残す|Hostと一回限りのCLIが同じ状態を並行更新したとき、一方の更新を失うとclaimや通知Journalが消える|src/runtime/cli-task-coordinator-lock.ts:8; tests/integration/cli-task-coordinator-state-process.test.ts:68,78: 照合済み
- CASE|tests/integration/cli-task-coordinator-state-process.test.ts|86|残す|lock保持プロセスが異常終了した後にlockが残ると後続の状態変更が停止する。失敗した更新後の復旧も確認する|src/runtime/cli-task-coordinator-lock.ts:5,8; tests/integration/cli-task-coordinator-state-process.test.ts:88,93: 照合済み
- CASE|tests/integration/cli-task-coordinator-state-process.test.ts|102|残す|Finalizer処理が失敗した後にmailboxが塞がる、または内部エラーを返すと明示的な次操作や情報保護に影響する|src/runtime/cli-task-finalizer-mailbox.ts:86,123; tests/integration/cli-task-coordinator-state-process.test.ts:107,113: 照合済み
- CASE|tests/integration/cli-task-coordinator-state-process.test.ts|124|残す|要求CLI終了後に成功・失敗receiptを再取得できない、または再実行するとFinalizer結果が失われるかGit操作を重複し得る。両分岐を同一宣言で生成する|src/runtime/cli-task-finalizer-mailbox.ts:63,76,123; tests/integration/cli-task-coordinator-state-process.test.ts:123,136,143,147; requirements/04-workflow.md:176: 照合済み
- CASE|tests/integration/runner-availability-sync.test.ts|13|残す|同意保存後の再試行、手動停止、safety stop、Git remote変更をinstalled serviceが誤処理すると未準備RunnerがTaskを受領し得る|src/runtime/runner-availability-sync.ts:104,115,129,142,153; src/runtime/remote-cancel-production-host.ts:2114; tests/integration/runner-availability-sync.test.ts:86,88,90,93,94: 照合済み

## Findings

- 報告（未検証）: HEADは指定コミット8b19f239580201c5b686fb65d7850c9439cbde6fと一致した。
- 報告（未検証）: correlationのunitとintegrationは同じRunnerTaskIngressの投影を観測する。integrationは実SessionとファイルJournalを使い、削除候補のunitが確認する投影キーと不変性を保持する。
- 報告（未検証）: local-loopback統合テストはテスト専用fixtureからメッセージを生成しており、Control Plane製品経路を実行していない。同じRunner側の観測はcorrelation統合テストで代替できる。
- 報告（未検証）: HTTP statusのgetter読み取り回数テストは、数値を渡す現行のTask・Conversation両呼び出し元では観測されない性質を検査している。status値の分類テストは維持する。
- 報告（未検証）: package.jsonのtest:integration:compiledと.github/workflows/ci.yml:78は指定integrationテストを収集・実行する構成である。今回は契約の制約に従い実行していない。

## Follow-up

- なし
