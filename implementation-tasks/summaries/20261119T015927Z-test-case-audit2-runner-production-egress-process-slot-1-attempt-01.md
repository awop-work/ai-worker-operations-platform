# test-case-audit2-runner-production-egress-process 実行Summary

- Task: test-case-audit2-runner-production-egress-process
- Worker: slot-1
- Attempt: 2325f074-6cce-4568-95af-9a37cd881654
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T01:59:27.744Z

## 実行結果

固定コミットと作業ツリーの一致を確認し、指定52宣言をそれぞれ判定した。通常のinstalled service入口と製品コードを照合したが、一部は到達経路または代替テストの確認が不足するため未判定とした。読み取り専用で調査し、テストや実プロセスは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは8b19f239580201c5b686fb65d7850c9439cbde6fで、作業ツリーに差分なし。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|16|残す|installed VMのRepository policyが既定拒否で構成されず、許可範囲や用途が変わると境界が緩む|src/runtime/installed-vm-task-boundary.ts:259、src/security/egress-policy.ts:373、spec/requirements/05-local-runner.md:161: テスト本体とpolicy生成・利用箇所を静的に照合。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|60|未判定|各アドレス分類の既定拒否を検証するが、通常ホストでinspectDestinationが通信を制御する経路とOS側の代替検証を確認できていない|src/security/egress-policy.ts:443、src/runtime/installed-vm-task-boundary.ts:259、spec/requirements/05-local-runner.md:161: 削除判断には通常ホストの実際の通信強制経路との照合が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|85|未判定|明示許可されたprivate originと異なるportの区別を検証するが、通常ホストでその許可設定が到達する経路を確認できていない|src/security/egress-policy.ts:443、spec/requirements/05-local-runner.md:161: 削除判断には設定入口と代替検証の照合が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|118|未判定|originの完全一致とDNS解決後の許可を検証するが、通常ホストでこの判定が実通信に適用される経路を確認できていない|src/security/egress-policy.ts:443、src/security/egress-connection.ts:247: 削除判断には実通信経路と代替テストの照合が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|159|残す|不正なpolicyや偽造policyが実行gateに渡された場合、検証を失うと安全なpolicyとして受け入れるおそれがある|src/security/egress-policy.ts:351、src/execution/task-execution-gate-preparation.ts:264: 生成・継承時の検証を静的に照合。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|197|未判定|拒否時にrequesterを呼ばないことを検証するが、requestThroughPolicyの通常ホストからの呼出しを確認できていない|src/security/egress-connection.ts:360、tests/unit/awop-05-08-egress-policy.test.ts:204: 削除判断には利用者または同等の代替検証の確認が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|229|未判定|DNS応答の固定とpath保持を検証するが、通常ホストのrequesterが固定先を消費する経路を確認できていない|src/security/egress-connection.ts:247、src/security/egress-connection.ts:327: 削除判断には固定先を使う実通信経路の確認が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|260|未判定|DNS失敗やprivate回答でrequesterを呼ばないことを検証するが、通常ホストでこのAPIが実通信に使われるか確認できていない|src/security/egress-connection.ts:247、src/security/egress-connection.ts:327: 削除判断には実通信経路と代替検証の確認が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|305|未判定|resolver objectのA・AAAA両方を検証するが、通常ホストがこのresolver形式を使う証拠を確認できていない|src/security/egress-connection.ts:123、tests/unit/awop-05-08-egress-policy.test.ts:311: 削除判断にはresolverの製品側呼出しと代替検証の確認が必要。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|337|残す|Task準備時のpolicy継承が別policyや偽造policyを受け入れると、子孫への境界が変わる|src/execution/task-execution-gate-preparation.ts:264、src/security/egress-policy.ts:428: 実際の継承呼出しを静的に照合。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|369|未判定|未発行destinationのgetterを読む前の拒否を検証するが、通常ホストから未発行objectが到達する経路を確認できていない|src/security/egress-connection.ts:234、src/security/egress-connection.ts:343: 削除判断には信頼境界と呼出し経路の確認が必要。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|51|未判定|再exportの同一性だけを検証する。実利用側がこの公開口に依存するか確認できていない|tests/unit/awop-05-11-c2-production-host.test.ts:51、src/runtime/remote-cancel-production-host.ts:1684: 削除判断には再exportの利用箇所と公開契約の確認が必要。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|56|残す|serviceのtest-only VM引数が不正でも有効化されると意図しないfixtureで起動する|src/runtime/main.ts:841、src/runtime/main.ts:1517: 通常のserviceコマンド入口と照合。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|93|残す|installed test-only VMのTask期限や観測不能時の状態が変わると試験Taskが長時間残る、または停止確認を誤る|tests/unit/awop-05-11-c2-production-host.test.ts:105、src/runtime/installed-vm-task-boundary.ts:96、src/security/vm-task-os-boundary.ts:1288: 構成と検証対象を静的に照合。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|125|残す|installed VM構成で認可、resource、停止、egress gateが欠けるとTask実行時の安全条件を失う|tests/unit/awop-05-11-c2-production-host.test.ts:178、src/runtime/installed-vm-task-boundary.ts:259、src/execution/task-execution-gate-preparation.ts:264: 各gateの組立てとassertionを照合。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|268|残す|service停止後もclaimまたはRemote Cancel loopが継続すると新規Taskを受ける、またはresourceが残る|tests/unit/awop-05-11-c2-production-host.test.ts:439、src/runtime/remote-cancel-production-host.ts:1684: 停止後のclaim回数とloop終了の観測を確認。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|468|残す|TaskとRemote Cancelが異なるSessionを使うとCancelや結果のidentityが一致しない|tests/unit/awop-05-11-c2-production-host.test.ts:581、src/runtime/remote-cancel-production-host.ts:1800: 接続回数と両loopのSession IDを照合するassertionを確認。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|589|残す|通常service入口からclaim loopへの配線が切れると登録済みRunnerがTaskを受領できない|tests/unit/awop-05-11-c2-production-host.test.ts:730、src/runtime/main.ts:1434、src/runtime/main.ts:1517: 通常service入口とclaim観測を照合。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|747|残す|bootstrap失敗時に生の例外が診断に出ると秘密情報が漏れる|tests/unit/awop-05-11-c2-production-host.test.ts:751、src/runtime/remote-cancel-production-host.ts:1800: 例外文字列を診断に含めないassertionを確認。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|767|残す|既知のcredential停止理由を安全なコードに変換できないと利用者が停止理由を判断できず、詳細を出すと情報が漏れる|tests/unit/awop-05-11-c2-production-host.test.ts:780、tests/unit/awop-05-11-c2-production-host.test.ts:814: 許可理由とURL非出力のassertionを確認。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|819|残す|未知のcredential停止理由をそのまま診断に表示すると秘密情報が漏れる|tests/unit/awop-05-11-c2-production-host.test.ts:833、tests/unit/awop-05-11-c2-production-host.test.ts:867: 未知理由の置換と秘密文字列の非出力を確認。
- CASE|tests/unit/awop-05-11-c2-production-host.test.ts|871|残す|登録済みserviceでclaimからWorktree解決・Result送信への配線が切れるとTaskを処理できない|tests/unit/awop-05-11-c2-production-host.test.ts:1036、src/runtime/main.ts:1434: WorktreeとDISABLED Resultの観測を確認。実際のTask成功を検証するケースではない。
- CASE|tests/unit/awop-05-08-process-group.test.ts|88|残す|不正な引数やcwd・env上書きを受け入れると隔離条件を外してprocessを開始し得る|src/security/process-group.ts:312、src/security/process-group.ts:338: 起動時の入力検証と隔離optionを照合。
- CASE|tests/unit/awop-05-08-process-group.test.ts|121|残す|不適切なsignalや現在processへのsignalを許すとRunner自身の停止などを招く|src/security/process-group.ts:419、tests/unit/awop-05-08-process-group.test.ts:121: signal制約を照合。
- CASE|tests/unit/awop-05-08-process-group.test.ts|132|未判定|無効な待機時間の拒否を検証するが、通常ホストから不正値が渡る経路と代替テストを確認できていない|src/security/process-group.ts:274、src/security/process-group.ts:449: 削除判断には値の供給元と近接テストの照合が必要。
- CASE|tests/unit/awop-05-08-process-group.test.ts|155,176|残す|子孫観測が欠落または不完全でも停止完了と扱うと残存processを見逃す|src/security/process-group.ts:660、spec/requirements/05-local-runner.md:102: 両ケースの異なる観測状態とrelease blockerを確認。
- CASE|tests/unit/awop-05-08-process-group.test.ts|197|残す|SIGTERMで停止可能なgroupの正常終了を確認できないと安全な停止とresource解放が進まない|src/security/process-group.ts:687、tests/unit/awop-05-08-process-group.test.ts:215: 実process fixtureによる正常停止の観測を確認。
- CASE|tests/unit/awop-05-08-process-group.test.ts|227|残す|SIGTERMを無視するgroupにSIGKILLが届かなければTaskが停止期限を超えて残る|src/security/process-group.ts:708、spec/requirements/05-local-runner.md:98: 強制停止とgroup消滅のassertionを確認。
- CASE|tests/unit/awop-05-08-process-group.test.ts|257|残す|観測済み子孫が生存中でも停止成功とすると旧Taskが残ったまま次へ進む|src/security/process-group.ts:660、tests/unit/awop-05-08-process-group.test.ts:269: 生存PIDがrelease blockerになることを確認。
- CASE|tests/unit/awop-05-08-process-group.test.ts|285|残す|SIGKILL後の再観測で新たに見つかった子孫を無視すると残存processを見逃す|src/security/process-group.ts:708、tests/unit/awop-05-08-process-group.test.ts:292: 後段だけに現れるPIDを257行のケースと比較。
- CASE|tests/unit/awop-05-08-process-group.test.ts|315|残す|子孫観測providerの例外を成功扱いすると停止を確認できないまま解放する|src/security/process-group.ts:581、tests/unit/awop-05-08-process-group.test.ts:322: 両停止段階での例外とrelease blockerを確認。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|191|未判定|optional dependencyの不正値を拒否するが、各値が通常ホストから不正に供給される経路と代替テストを確認できていない|src/runtime/main.ts:516、src/runtime/main.ts:566: 削除判断には依存注入元と近接テストの照合が必要。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|212|残す|OS境界がない状態で受信Taskを開始すると隔離なしでRepository commandを実行し得る|tests/unit/awop-05-08-runner-entrypoint.test.ts:244、src/runtime/main.ts:800: 受信からDISABLED結果までのassertionを確認。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|265|未判定|正規化済みadapterの入口を検証するが、通常ホストがその形式を使うか、他の入口テストが同じcallback配線を検証するか未確認|src/runtime/main.ts:800、tests/unit/awop-05-08-runner-entrypoint.test.ts:268: 削除判断には通常ホスト呼出しと代替テストの照合が必要。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|281|残す|初回reconciliationが安全状態に達しないのにTask hostを開始すると旧Executionの整理前に新Taskを受け得る|src/runtime/main.ts:721、spec/requirements/05-local-runner.md:102: reconciliation結果のgateと照合。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|312|残す|Checkpointのない正常な初回起動を拒否するとidle Runnerが利用不能になる|tests/unit/awop-05-08-runner-entrypoint.test.ts:326、src/runtime/main.ts:721: 実ReconcilerのEMPTY状態と起動観測を確認。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|352|残す|Repository Binding publisherなしでTask hostを接続すると後続のRepository操作や復旧に必要な対応付けを失い得る|src/runtime/main.ts:716、tests/unit/awop-05-08-runner-entrypoint.test.ts:355: 接続前の拒否を確認。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|379|未判定|不完全なadapterを接続前に拒否するが、この不正形状を通常ホストが作る経路と同等の代替検証を確認できていない|tests/unit/awop-05-08-runner-entrypoint.test.ts:384、src/runtime/main.ts:516: 削除判断にはadapter供給元と代替テストの照合が必要。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|406|残す|transport未接続でもcallbackを実行すると認証済みSessionなしでTask hostが動き得る|tests/unit/awop-05-08-runner-entrypoint.test.ts:420、src/runtime/main.ts:800: callback非実行のassertionを確認。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|433|未判定|直接起動用reportの固定値を検証するが、通常のservice入口は別経路であり、このreportの代替検証を確認できていない|src/runtime/main.ts:657、src/runtime/main.ts:814、src/runtime/main.ts:1517: 削除判断には直接起動経路を観測する代替テストの確認が必要。
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|444|残す|availability報告失敗後に再試行しない、重複送信する、またはhost停止後もtimerが残ると状態が古くなるかresourceが残る|src/runtime/main.ts:765、tests/unit/awop-05-08-runner-entrypoint.test.ts:444: 再試行・非重複・停止後のtimerを確認。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|27|残す|test-only activationや不変Host portの検証を失うと意図しないfixtureまたは変更可能な境界を受け入れ得る|src/security/vm-task-os-boundary.ts:276、src/security/vm-task-os-boundary.ts:293: factory入口の拒否条件を照合。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|62|未判定|欠けたHost操作の拒否とgetter読取順を検証するが、通常の固定Host portで欠落や副作用付きgetterが生じる経路を確認できていない|src/security/vm-task-os-boundary.ts:287、src/security/vm-task-os-boundary.ts:313: 削除判断にはHost port供給元と必要な代替検証の確認が必要。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|83|残す|Hostの有効性検査が失敗した際に開始を許す、または例外詳細を漏らすと安全境界と診断の秘匿性を損なう|src/security/vm-task-os-boundary.ts:324、tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:83: 例外の安全な変換を確認。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|100,113|残す|Host起動またはcleanupの上限を受け入れない検証が壊れると試験Taskの起動・停止待機が過大になる|src/security/vm-task-os-boundary.ts:297、src/security/vm-task-os-boundary.ts:305: 別々の上限を同じ影響としてまとめた。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|126|残す|test-only Guest Task期限の上限を失うと試験Taskが想定以上に実行される|src/security/vm-task-os-boundary.ts:1296、tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:126: 有効値と上限超過のassertionを確認。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|149|残す|結果読取だけあり停止操作のない部分的境界を受け入れるとTask開始後にGuestを安全に停止できない|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:149、src/execution/task-execution-process.ts:394: 開始前の部分的lifecycle拒否を確認。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|174|残す|Guest結果のchannel、終了値、解放状態が一致しないのに成功扱いすると偽の完了や未解放resourceを見逃す|src/execution/task-execution-process.ts:341、src/execution/task-execution.ts:615: 結果検証と製品側の読取呼出しを照合。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|221|残す|Guest停止済みでもHost stateが残る場合に結果受理と安全停止を混同すると未解放resourceを見逃す、または停止済みを誤認する|src/execution/task-execution-process.ts:381、src/execution/task-execution-process.ts:411: 結果受理と停止判定の異なる条件を照合。
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|241|未判定|Guest結果のproperty読取順だけを検証するが、その順序が実際のHost結果で安全上必要か確認できていない|src/execution/task-execution-process.ts:355、tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:241: 削除判断には結果objectの信頼境界と副作用付きpropertyの到達可能性の確認が必要。

## Findings

- 報告（未検証）: 通常のserviceコマンドはsrc/runtime/main.ts:1517からinstalled serviceへ進む。直接起動用のDISABLED reportだけでは通常入口の動作を代表しない。
- 報告（未検証）: 許可範囲の静的検索では、egress判定・request helperを通常ホストから実通信に呼び出す箇所を確認できなかった。policy生成・継承が存在することだけではDNS固定や通信遮断の強制を証明できない。
- 報告（未検証）: 残す判定は、そのケースが検証する故障と影響に基づく。全リポジトリの重複不存在を証明したものではない。

## Follow-up

- 未判定ケースについて、通常ホストからの到達経路と、削除時に残す具体的な代替テストを照合する。
