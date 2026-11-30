# test-case-audit2-runner-redaction-and-durable-execution-entry 実行Summary

- Task: test-case-audit2-runner-redaction-and-durable-execution-entry
- Worker: slot-1
- Attempt: 064f6cb0-b0a8-42bb-ac80-20f3342582f3
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:34:31.111Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定36宣言を読み取り専用で判定した。判定は各宣言全体を対象とし、実行はしていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。テスト実行は隔離環境の準備が許可されていないため行っていない。
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|91|残す|検出済み本文とmetadataを伏字にして表示する際、秘密や元本文がPreviewへ漏れると利用者に露出する。再送テストは送信内容を検証するが表示用metadataと元本文フィールドは確認しない。|src/artifacts/artifact-secret-redaction.ts:616; tests/unit/awop-09-09-secret-scanner-retry.test.ts:385; requirements/09-interface-and-artifacts.md:224: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|106|残す|複数の複数行PEMが本文とJSON metadataにある場合、境界だけ消して鍵本体を残すとPreviewから漏れる。|src/artifacts/artifact-secret-redaction.ts:132; src/artifacts/artifact-secret-redaction.ts:189; requirements/09-interface-and-artifacts.md:224: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|136|残す|不完全・不一致・途中で途切れたPEMは安全な範囲を特定できず、部分伏字で表示すると秘密が残る。|src/artifacts/artifact-secret-redaction.ts:132; src/artifacts/artifact-secret-redaction.ts:192; requirements/09-interface-and-artifacts.md:224: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|168|統合後削除可|伏字候補を再検査してから送信可能にする経路は必要。送信順序と秘密除去は近傍テストが確認するが、候補ID・Artifact ID・PASSED状態の対応は明示していないため、削除前にその検証を移す。|tests/unit/awop-09-09-secret-scanner-retry.test.ts:385; src/artifacts/artifact-secret-redaction.ts:690; requirements/09-interface-and-artifacts.md:222: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|182|残す|編集で新候補を作る際に親と状態を混同すると、未検査の編集内容が送信可能になる。201行は合格済み候補の編集を扱い、この親子関係は確認しない。|src/artifacts/artifact-secret-redaction.ts:635; tests/unit/awop-09-09-secret-redaction-preview.test.ts:201: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|201|残す|検査合格後の編集で秘密を再導入した場合、以前の合格を引き継ぐと秘密を送信できる。|src/artifacts/artifact-secret-redaction.ts:649; src/artifacts/artifact-secret-redaction.ts:697; requirements/09-interface-and-artifacts.md:222: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|218|残す|Scannerが契約外の結果を返す故障時に候補を送信可能として扱わない境界を検証する。実Scannerの通常結果だけではこの異常分岐を通らない。|src/artifacts/artifact-secret-redaction.ts:715; src/artifacts/artifact-secret-redaction.ts:733: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|230|削除可|検査結果のstatus getterが例外を投げる人工的な依存先を作っている。通常のScanner結果はデータであり、例外秘匿と不正結果の拒否は218行とScanner・送信経路の異常結果テストで扱う。|src/artifacts/artifact-secret-redaction.ts:697; tests/unit/awop-09-09-secret-redaction-preview.test.ts:218; tests/unit/awop-09-09-secret-scanner-retry.test.ts:2019: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|245|残す|スキャン失敗で検出箇所が不明な隔離データからPreviewを作ると、秘密を伏字できないまま表示するおそれがある。|src/artifacts/artifact-secret-redaction.ts:616; requirements/09-interface-and-artifacts.md:224: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|15|残す|公開CLIが常駐hostのsocketを使う際、転送・状態表示・所有者限定権限・二重起動防止・停止後案内が壊れると別host操作や情報露出につながる。実IPCを使う。|src/runtime/main.ts:1002; src/runtime/runner-cli-bridge.ts:32; src/runtime/runner-cli-bridge.ts:60: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|45|残す|socket位置に通常ファイルがある場合の保護、実行例外の秘匿、権限が緩いsocketの拒否を実IPCで確認する。壊れると既存ファイル破壊や情報露出が起きる。|src/runtime/runner-cli-bridge.ts:36; src/runtime/runner-cli-bridge.ts:60; src/runtime/runner-cli-bridge.ts:171: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|61|残す|command-file経由の回答でquestion IDを保持し一度だけhostへ渡すことを確認する。取り違えや二重送信は別の判断への回答や重複変更につながる。呼出回数の検証は応答喪失時の再試行全般を証明しない。|tests/unit/runner-cli-bridge.test.ts:61; src/runtime/runner-cli-bridge.ts:83; requirements/10-deployment-and-quality.md:112: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|74|残す|短縮listを実IPCで2回実行し、Project binding・稼働provider・新規operation IDの補完と不正入力の拒否を確認する。誤補完は別bindingへの要求や操作ID衝突を招く。|src/runtime/runner-cli-bridge.ts:83; src/runtime/runner-task-read-defaults.ts:1: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|108|残す|Project IDを省略したlistに対し、CLIが利用者向けの具体的な入力案内を返す必要がある。74行の不正clientは別の入力分岐。|tests/unit/runner-cli-bridge.test.ts:101; src/runtime/runner-task-read-defaults.ts:1: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|186|残す|providerやbindingの欠落、defaults取得失敗時に実IPCが実行を止め、適切な案内または秘匿済みエラーを返す。表の偽装例だけでなく実運用上の欠落・例外も含む。|tests/unit/runner-cli-bridge.test.ts:112; src/runtime/runner-cli-bridge.ts:122; src/runtime/runner-task-read-defaults.ts:1: 静的照合
- CASE|tests/unit/runner-cli-bridge.test.ts|204|残す|明示済みのclient・operation IDをdefaultsが上書きすると意図しないproviderや再試行IDで実行される。74行は省略時、186行は欠落時を扱う。|tests/unit/runner-cli-bridge.test.ts:74; tests/unit/runner-cli-bridge.test.ts:186; src/runtime/runner-task-read-defaults.ts:1: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|30|残す|短縮receive・resumeでbinding、provider、対象Task、前回Execution、新規operation IDを正しく補う必要がある。誤ると別実行の再開や操作の衝突が起きる。|src/runtime/runner-task-command-defaults.ts:109; requirements/05-local-runner.md:119: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|44|残す|回答先のTask・現Execution・選択肢が一致しない場合に拒否しないと古い判断や別Taskへ回答する。|src/runtime/runner-task-command-defaults.ts:44; src/runtime/runner-task-command-defaults.ts:98: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|55|残す|resume時に別TaskのExecutionを借用しないことと、明示された再試行identityを維持することを検証する。30行は正常な同一Taskの補完のみ。|src/runtime/runner-task-command-defaults.ts:115; tests/unit/runner-task-command-defaults.test.ts:30: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|60|残す|実IPCで変更要求の実行前にoperation IDを表示し、応答喪失後の照合を可能にする。無効入力や選択肢照会で変更を実行しないことも確認する。|src/runtime/runner-cli-bridge.ts:122; requirements/10-deployment-and-quality.md:112: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|84|残す|依存先が例外を返すとき、過去の案内文に含まれる非公開の選択肢をIPCエラーとして再表示しない。listとanswerの両経路で実行停止も確認する。|src/runtime/runner-task-command-defaults.ts:91; src/runtime/runner-cli-bridge.ts:122; tests/unit/runner-cli-bridge.test.ts:186: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|110|削除可|依存結果のgetterが過去の案内例外を投げる人工的なオブジェクトを注入する。通常の永続状態・設定はデータとして読み込まれ、依存取得時の実際の例外秘匿は84行が実IPCで確認する。|tests/unit/runner-task-command-defaults.test.ts:84; src/runtime/runner-task-command-defaults.ts:91; src/runtime/runner-cli-bridge.ts:122: 静的照合
- CASE|tests/unit/runner-task-command-defaults.test.ts|135|削除可|同じ不正選択肢と同じ案内を44行が既に検証する。44行はさらに正常な回答と対象・通知の不一致も確認する。|tests/unit/runner-task-command-defaults.test.ts:44; src/runtime/runner-task-command-defaults.ts:103: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|25|残す|対話入力の無効番号を拒否し、表示した依頼ID・選択肢・新しい操作IDを送る。誤ると意図しない判断が送信され、結果不明時の照合も難しくなる。82行は無効番号と操作ID表示を確認しない。|src/runtime/runner-task-interaction.ts:30; tests/unit/runner-task-interaction.test.ts:82: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|35|残す|EOFまたは中断と同時に入力が返る場合、回答を自動送信すると利用者の意思なしに判断が成立する。|src/runtime/runner-task-interaction.ts:37; src/runtime/runner-task-interaction.ts:90: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|41|残す|受理済み回答を永続journalから復元し、別operationで同じ判断を再回答せず、自動再開しないことを確認する。故障すると再起動後に二重回答や意図しない続行が起きる。|tests/unit/runner-task-interaction.test.ts:41; requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|59|残す|別端末で判断が解決された後に旧プロンプトの入力が届く競合で、旧回答を送信しない。35行は同一プロンプトのEOF・中断を扱う。|src/runtime/runner-task-interaction.ts:90; tests/unit/runner-task-interaction.test.ts:35: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|71|残す|監視が先に終了しても送信中の回答結果を待ち、失敗を終了コードに反映する。待たなければ失敗を成功と誤認する。|src/runtime/runner-task-interaction.ts:98; src/runtime/runner-task-interaction.ts:109: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|82|残す|対話選択が実IPCを通って正しい判断へ届き、Ctrl+Cが監視のみを終了し、明示的resume案内を表示する。送信先はstubであり外部実行の停止まで証明するものではない。|src/runtime/runner-task-watch-cli.ts:9; src/runtime/runner-task-interaction.ts:46; tests/unit/runner-task-watch.test.ts:28: 静的照合
- CASE|tests/unit/runner-task-interaction.test.ts|106|残す|永続結果とjournal状態の組が不一致の場合にreplayを拒否し、整合する場合は副作用を再実行せず結果を返す。各終了状態の対応誤りは誤った結果反映や重複操作につながる。保存はメモリ内fileSystemであり実プロセス再起動の検証ではない。|src/execution/runner-task-ingress-durable.ts:194; src/execution/runner-task-ingress.ts:363; requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/runner-task-watch.test.ts|16|残す|監視scopeが不正、claimが別Task、通知が旧Executionの場合、誤った履歴や判断を利用者に見せない。|src/runtime/runner-task-watch.ts:16; src/runtime/runner-task-watch.ts:34; requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/runner-task-watch.test.ts|28|残す|実IPC監視中に別の変更要求を処理し、更新を配信し、abort後にpollingを停止する。壊れると操作が詰まる、更新が見えない、または監視終了後も資源を消費する。|src/runtime/runner-cli-bridge.ts:92; src/runtime/runner-cli-bridge.ts:97: 静的照合
- CASE|tests/unit/runner-task-watch.test.ts|55|残す|監視時の権限拒否と途中のExecution変更で配信を停止し、内部例外を隠す。権限喪失後や別Executionの情報が流れることを防ぐ。|src/runtime/runner-cli-bridge.ts:101; src/runtime/runner-cli-bridge.ts:109; requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/runner-task-watch.test.ts|66|残す|判断待ち状態が通知journalより先に保存される短い期間、監視がWAITINGを表示しつつ存在しない回答先を提示しない。|src/runtime/runner-task-watch.ts:59; src/runtime/runner-task-watch.ts:68: 静的照合
- CASE|tests/unit/runner-task-watch.test.ts|72|残す|大きい正常な進捗履歴をIPC上限内に収め、最新通知と省略表示を保持する。壊れると監視が切断されるか最新状態を見失う。|src/runtime/runner-task-watch.ts:74; src/runtime/runner-cli-bridge.ts:114: 静的照合
- CASE|tests/unit/runner-task-watch.test.ts|84|削除可|同一contextのclaim getterが2回目だけ過去の案内例外を投げる人工的なオブジェクトを注入し、内部関数から同一例外が伝播することを確認している。公開IPCでは例外を秘匿して監視失敗とすることを55行が確認する。|tests/unit/runner-task-watch.test.ts:55; src/runtime/runner-cli-bridge.ts:101; src/runtime/runner-cli-bridge.ts:120: 静的照合

## Findings

- 報告（未検証）: 削除可は4宣言、統合後削除可は1宣言、残すは31宣言。168行の削除には指定したidentityと状態の検証を代替先へ移す必要がある。
- 報告（未検証）: 実IPCを使うテストも同一テストプロセス内のsocketとstubを用いており、別プロセスの実CLIや実サービスを検証したという意味ではない。

## Follow-up

- なし
