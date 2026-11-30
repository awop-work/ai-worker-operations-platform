# test-case-audit2-runner-checkpoint 実行Summary

- Task: test-case-audit2-runner-checkpoint
- Worker: slot-2
- Attempt: b938cf1c-cd11-4664-8de9-e0c23f59efa3
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T16:22:16.852Z

## 実行結果

固定コミット8b19f239580201c5b686fb65d7850c9439cbde6fの指定24宣言を照合し、すべて残すと判定した。各ケースの故障条件を同等に検出する、確認済みの代替テストはない。Host側の一部テストには検証上の限界がある。読み取り専用で調査し、テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-04-13-host-checkpoint.test.ts|16|残す|未発行入力、Worktree欠落、期限切れ、Runner不一致、session変更時に保存成功を認めると不正な再開情報になる。分岐ごとの拒否を維持する必要がある|src/runtime/task-checkpoint-host.ts:264、src/runtime/task-checkpoint-host.ts:427、tests/integration/awop-04-13-host-checkpoint.test.ts:70: 判定済み。ただし欠落Worktreeを共通fixtureに使うため、各条件の独立した検出力には限界がある。
- CASE|tests/unit/awop-04-13-host-checkpoint.test.ts|48|残す|Git観測workerが失敗したときに入力生成を拒否しなければ、未確認のGit状態でCheckpointを作るおそれがある|src/runtime/task-checkpoint-host.ts:101、src/runtime/task-checkpoint-host.ts:293、tests/integration/awop-04-13-host-checkpoint.test.ts:77: 判定済み。保存回数のassertionは入力生成だけの呼出しでは保存経路自体を通らないため、保存禁止の統合検証にはならない。
- CASE|tests/unit/awop-04-13-host-checkpoint.test.ts|63|残す|Git観測が期限を超えて応答しない場合、待機が継続すると停止期限を超える|src/runtime/task-checkpoint-host.ts:103、src/runtime/task-checkpoint-host.ts:110、spec/requirements/05-local-runner.md:98: 判定済み。期限後の拒否は検証するが、workerの実際の終了完了までは検証していない。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|10|残す|通常Checkpointの契約取込みやCANCELとの振分けを誤ると、CancelにCheckpoint経路を適用するおそれがある|src/runtime/task-checkpoint-command.ts:30、src/runtime/task-checkpoint-command.ts:36、src/execution/runner-task-ingress.ts:271、spec/requirements/05-local-runner.md:106: 判定済み。通常の統合ケースは成功する契約を扱うが、CANCELとの振分けを直接比較していない。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|18|残す|余分なpathやsource、無効な契約・version・operationを受け入れると、不正な停止要求や非公開情報が経路に入る|src/runtime/task-checkpoint-command.ts:6、src/runtime/task-checkpoint-command.ts:36: 判定済み。5種類の入力は別々の検証分岐を通る。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|23|残す|transport scopeと契約のproject・repositoryが食い違う要求を通すと、別scopeの停止や保存に結び付くおそれがある|src/runtime/task-checkpoint-command.ts:65、src/execution/runner-task-ingress.ts:331、tests/integration/awop-04-13-normal-checkpoint.test.ts:217: 判定済み。近い統合ケースのsession等の不一致はscope・契約repositoryの各分岐の代替にならない。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|52|残す|入力のaccessorを検証中に実行すると、副作用や例外が境界内で発生する|src/runtime/task-checkpoint-command.ts:6、tests/unit/awop-04-13-normal-checkpoint.test.ts:18: 判定済み。18行は不正値の拒否を確認するが、getterが実行されないことは確認しない。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|53|残す|通常のCOMPLETED結果やコピーされた解放観測をHostの権威ある観測と誤認すると、停止・完了を偽って記録するおそれがある|src/runtime/task-checkpoint-host.ts:30、src/runtime/task-checkpoint-host.ts:43、src/execution/runner-task-ingress-durable.ts:141: 判定済み。Host発行receiptのコピー拒否を扱う統合ケースとは入力が異なる。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|59|残す|Checkpoint IOが停止期限を超えて待ち続けると、processの停止猶予が延びる|src/runtime/task-checkpoint-command.ts:91、src/execution/runner-task-ingress.ts:342、spec/requirements/05-local-runner.md:98: 判定済み。Host Git workerの期限テストは別の待機経路である。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|63|残す|Host receiptなしのCHECKPOINT結果をJournalに記録すると、保存と安全停止を確認できない結果が再利用され得る|src/execution/runner-task-ingress-durable.ts:141、src/execution/runner-task-ingress-durable.ts:143、tests/integration/awop-04-13-host-checkpoint.test.ts:107: 判定済み。コピーされたreceiptの拒否と、receipt自体がないoperation markerの拒否は別条件。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|68|残す|元操作のJournalが読めない場合に処理を継続すると、停止対象の同一性を確認せずCheckpointを作るおそれがある|src/runtime/task-checkpoint-host.ts:382、src/runtime/task-checkpoint-host.ts:386、src/execution/runner-task-ingress.ts:328: 判定済み。read失敗とstorage不正を扱い、後続list・保存を行わないことを確認する。
- CASE|tests/unit/awop-04-13-normal-checkpoint.test.ts|97|残す|開始状態、終了状態、安全停止、保持resourceの判定を誤ると、解放できていない作業にreceiptを付けるおそれがある|src/runtime/task-checkpoint-host.ts:18、src/runtime/task-checkpoint-host.ts:49、tests/integration/awop-04-13-host-checkpoint.test.ts:120: 判定済み。近い統合ケースはresource保持の一例であり、状態の組合せ全体は代替しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|110|残す|Checkpoint作成時にidentity、Git状態、未完了command、保存時刻またはchecksumが欠けると、照合や再開判断を誤る|src/recovery/checkpoint.ts:417、spec/requirements/05-local-runner.md:108、tests/integration/awop-04-13-host-checkpoint.test.ts:80: 判定済み。統合ケースは実保存を扱うが、この宣言のidentity・保存時刻など全assertionを代替しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|123|残す|不正identity、循環参照、JSONに保存できない値、無効digestを通すと保存失敗や不正な再開情報につながる|src/recovery/checkpoint.ts:354、src/recovery/checkpoint.ts:417、src/recovery/checkpoint.ts:566: 判定済み。各入力は異なる検証条件であり、150行の診断検証だけでは代替できない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|150|残す|不正保存データや例外を投げる入力の診断で値やpathを露出すると、秘密情報がエラーへ漏れるおそれがある|src/recovery/checkpoint.ts:354、src/recovery/checkpoint.ts:545、src/recovery/checkpoint.ts:576: 判定済み。176行は正規フィールド名の診断を確認するが、敵対的な例外や保存値の秘匿を代替しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|176|残す|必須フィールドの欠落や不正値を受理すると、破損Checkpointを再開情報として扱うおそれがある|src/recovery/checkpoint.ts:354、src/recovery/checkpoint.ts:460、src/runtime/task-checkpoint-host.ts:556: 判定済み。具体的な各フィールドの不正入力を維持する必要がある。正確な診断文言を固定する必要性は別途見直せる。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|191|残す|保存後に内容が変わったrecordを直接検証で受理すると、Hostが改変された保存結果を信用するおそれがある|src/recovery/checkpoint.ts:460、src/runtime/task-checkpoint-host.ts:556、tests/unit/awop-05-09-checkpoint-state.test.ts:263: 判定済み。263行は別のinspect/read経路を検証する。統合ケースにも改変検出はあるが、単体ケースの検証経路とは異なる。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|200|残す|同じJSON内容でもキー順でchecksumが変わると、保存・再読込後の整合性照合が不安定になる|src/recovery/checkpoint.ts:367、src/recovery/checkpoint.ts:405、src/recovery/checkpoint.ts:454: 判定済み。単なるchecksum形式や改変検出のテストではキー順の安定性を代替しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|213|残す|途中まで書いて失敗したとき既存ファイルを壊すと、最後に保存されたCheckpointから復旧できなくなる|src/recovery/checkpoint.ts:523、spec/requirements/05-local-runner.md:119、tests/unit/awop-05-09-checkpoint-state.test.ts:234: 判定済み。234行はrename失敗であり、部分書込みを再現しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|234|残す|一時ファイル作成後のrename失敗で既存Checkpointが壊れるか一時ファイルが残ると、復旧情報またはローカル状態に影響する|src/recovery/checkpoint.ts:523、tests/unit/awop-05-09-checkpoint-state.test.ts:213: 判定済み。213行のwrite失敗はrenameまで到達しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|248|残す|途中で切れたJSONを有効なCheckpointとして扱うと、不完全な状態から再開するおそれがある|src/recovery/checkpoint.ts:545、src/recovery/checkpoint.ts:584、src/recovery/reconnect-reconcile.ts:228: 判定済み。263行は構文が有効でchecksumだけが異なる別の故障を扱う。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|263|残す|保存済みrecordのchecksum不一致を受理すると、改変や破損を見逃して再開するおそれがある|src/recovery/checkpoint.ts:454、src/recovery/checkpoint.ts:578、src/recovery/reconnect-reconcile.ts:231: 判定済み。191行の直接検証は保存済みデータの読込みと分類を代替しない。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|282|残す|Checkpoint未作成時のENOENTを不正な保存データや架空のCheckpointとして扱うと、初回処理や復旧判断が誤る|src/recovery/checkpoint.ts:545、src/recovery/checkpoint.ts:576、src/recovery/reconnect-reconcile.ts:242: 判定済み。読込みIO失敗や破損データとは異なるEMPTY分岐。
- CASE|tests/unit/awop-05-09-checkpoint-state.test.ts|290|残す|読込み権限・IO障害を破損やchecksum不一致と誤分類すると、復旧時の待機理由と対処判断が誤る|src/recovery/checkpoint.ts:545、src/recovery/checkpoint.ts:578、src/recovery/reconnect-reconcile.ts:228: 判定済み。例外に紛らわしいcodeがあってもREAD_FAILEDとして扱うことを確認する。

## Findings

- 報告（未検証）: 観測: 指定は3ファイル合計24宣言で、各宣言を検証方法配列に1回ずつ記載した。HEADは指定コミットと一致した。
- 報告（未検証）: 提案: Host checkpointの16行は各異常条件が独立して拒否されるfixtureに改善できる。48行は保存経路を通す統合検証、63行はworker終了の観測を追加すると、それぞれのテスト名に近い保証になる。
- 報告（未検証）: 未解決: 現在のテストの実行結果と、すべての代替候補の有無は確認していない。依頼は読み取り専用で、隔離環境の準備なしの実行を禁じている。

## Follow-up

- なし
