# test-case-audit2-runner-parent-cli-and-manual-integration 実行Summary

- Task: test-case-audit2-runner-parent-cli-and-manual-integration
- Worker: slot-2
- Attempt: 26b9f497-2960-4d99-ab97-4ef4f1c628ba
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:53:39.377Z

## 実行結果

指定された25宣言を固定コミットで照合し、24件を残す、1件を削除可と判定した。実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 8b19f239580201c5b686fb65d7850c9439cbde6f
- CASE|tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts|125|残す|予約コマンドに余分な引数やAI_CLI種別を渡した場合、通常のコマンド経路として誤解釈される危険がある。正常な実Git統合ケースは不正入力を検査しない。|src/execution/runner-task-ingress-parsing.ts:339; tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:124: 読取照合
- CASE|tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts|148|残す|同一操作の重複と再起動後の再配送で検証やBinding公開を再実行すると、結果の一貫性が失われる。実Gitケースは同一インスタンスでの重複のみ確認する。|src/execution/runner-task-ingress.ts:704; tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:124: 読取照合
- CASE|tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts|218|残す|不正な検証コンテキストではGitを起動せずWAITINGにする必要があり、誤ったRepositoryへの照会や誤確認を防ぐ。正常な実Gitケースはこの失敗経路を通らない。|src/runtime/main.ts:400; src/execution/runner-task-ingress.ts:812; tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:124: 読取照合
- CASE|tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts|245|残す|検証器が検証理由と同名のcodeを付けて例外を投げた際、正規のWAITING結果に偽装されると障害の意味が変わる。例外時はDISABLEDになることを確認する。|src/execution/runner-task-ingress.ts:850; tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:218: 読取照合
- CASE|tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts|266|残す|確認結果を通常Resultの内部に入れるなどEnvelope形状を壊すと受信側に統合判定が届かない。実Gitケースは配送Envelopeを通らない。|src/transport/task-transport-http.ts:740; tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:124: 読取照合
- CASE|tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts|124|残す|一時Git remote上の実際のマージ内容をIngressから確認する接続が壊れると、手動統合済みでも確認できない。unitの模擬検証器ではGitとWorktreeの接続を代替できない。|src/runtime/main.ts:400; src/execution/runner-task-ingress.ts:812; tests/unit/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:148; spec/requirements/04-workflow.md:236: 読取照合
- CASE|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts|29|残す|Gateのroute bridgeが旧合成endpointを本番経路として許すと、製品接続が壊れていても受入検証が成功したように見える。|tests/integration/parent-cli-task-gate/parent-cli-loopback.ts:73; tests/integration/parent-cli-task-gate/parent-cli-loopback.ts:327: 読取照合
- CASE|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts|104|残す|live SessionがないGate実行を成功扱いすると、未実行を受入成功として報告する。後続の待機・再開ケースはSessionありの別条件である。|tests/integration/parent-cli-task-gate/parent-cli-runner-http.ts:525; tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts:125: 読取照合
- CASE|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts|125|残す|判断待ちhandoff開始時に判断元が失われると、利用者への通知とGateの失敗診断が不正確になる。欠落Session検査とは異なる実行経路。|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts:207; tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts:231; spec/requirements/04-workflow.md:116: 読取照合
- CASE|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts|240|残す|resume拒否時に診断が元の拒否を上書きしたり危険な情報を含むと、失敗原因の誤報や情報露出につながる。待機開始ケースはresume拒否を通らない。|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts:347; tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts:390: 読取照合
- CASE|tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts|402|残す|Gate用のControl Plane rootが未設定でもcompositionが進むと、想定外のコードを使った検証や誤った成功報告につながる。これは製品本体でなく検証ハーネスの安全な失敗を守る。|tests/integration/parent-cli-task-gate/parent-cli-production-composition.ts:220; tests/integration/parent-cli-task-gate/parent-cli-production-composition.ts:573: 読取照合
- CASE|tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts|79|残す|Claude子CLIの出力を会話hostへ渡し同一要求を再送した際、接続やreplayが壊れると応答欠落または重複実行が起こる。型互換だけの172行では実行を確認できない。|src/runtime/runner-conversation-production-host.ts:135; src/runtime/remote-cancel-production-host.ts:1129; tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts:172: 読取照合
- CASE|tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts|110|残す|実子プロセス出力にSecret候補が含まれるとき、安全停止と非転送が壊れると会話結果へ漏出する。unitの別入力検査に加えてプロセス出力境界を確認する。|src/runtime/cli-adapters/claude-code-cli-adapter.ts:6; tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:146; spec/requirements/13-decisions.md:38: 読取照合
- CASE|tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts|132|残す|制約付きPATHからCodexを起動し複数JSONLイベントの最終agent_messageを返す経路が壊れると、起動失敗や中間出力の誤表示が起きる。Claudeのreplayケースとは異なる。|src/runtime/cli-adapters/codex-cli-adapter.ts:6; src/runtime/cli-adapters/index.ts:26; tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts:79: 読取照合
- CASE|tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts|172|削除可|respondの存在だけを確認する実行時assertionは、Claude adapterをSupervisorとして受け入れ実際に応答・再送する79行のケースに含まれる。型代入の互換性も同ケースのhostへの渡し込みを型検査すれば確認できる。|tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts:79; src/runtime/runner-conversation-production-host.ts:135: 読取照合
- CASE|tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts|165|残す|両CLIから割当Taskを読む際に自動受領が混入すると、利用者の明示操作なしにTaskが受領される。claimケースは明示操作後の送信を確認する。|src/runtime/main.ts:977; tests/integration/awop-09-22-c2-runner-cli-claim.test.ts:81; spec/requirements/12-acceptance-scenarios.md:21: 読取照合
- CASE|tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts|262|残す|別Projectの読取拒否でTask payloadを出力すると権限外情報が露出する。正常読取やSession切断はこのサーバー拒否を代替しない。|tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts:295; src/runtime/cli-task-transport.ts:483; spec/requirements/12-acceptance-scenarios.md:35: 読取照合
- CASE|tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts|303|残す|読取応答前にlive Sessionが切断された場合、古い結果を標準出力へ出すと失効したSessionのTask情報が表示される。Project拒否ケースとは故障条件が異なる。|src/runtime/cli-task-transport.ts:483; tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts:335: 読取照合
- CASE|tests/integration/awop-09-22-c2-runner-cli-claim.test.ts|81|残す|明示的な受領・再開の要求や認証、サーバーの重複・拒否結果の表示が壊れると、誤受領や誤った操作結果を招く。readケースはclaimを送らない。|src/runtime/main.ts:1105; tests/integration/awop-09-22-c2-runner-cli-claim.test.ts:218; spec/requirements/12-acceptance-scenarios.md:35: 読取照合
- CASE|tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts|217|残す|両CLIでclaim済みのWorkerイベントがIngressからCoordinator journalへ届かないと、利用者は進捗や判断要求を受け取れない。このテストはmacOS限定でtest-only VM境界を使うため実VMの証明ではない。|src/runtime/cli-task-coordinator.ts:538; tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts:217; spec/requirements/05-local-runner.md:153: 読取照合
- CASE|tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts|69|残す|仕様意図の質問・回答が会話配送や判定sinkを通らないと、判断をControl Planeへ反映できない。Map欠落ケースは通常の質問と回答の配送を代替しない。|src/runtime/specification-intent-conversation.ts:78; src/runtime/remote-cancel-production-host.ts:999; tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts:157: 読取照合
- CASE|tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts|157|残す|既存ContractにMap Version IDがないまま独立した競合を確定すると、根拠のない競合判定を公開する。通常のMapあり会話はこの欠落条件を確認しない。|src/runtime/specification-intent-conversation.ts:100; tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts:69: 読取照合
- CASE|tests/integration/awop-09-19-c11-finalizer-production-session.test.ts|106|残す|Session経由でFinalizerのJournalに結び付いたResultを配送する経路が壊れると、完了結果が対象Executionへ届かない。208行は別のHTTP claimと配送再試行を確認する。|src/execution/runner-finalizer-ingress.ts:196; tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:190; tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:208: 読取照合
- CASE|tests/integration/awop-09-19-c11-finalizer-production-session.test.ts|208|残す|Finalizer Resultの配送拒否後に再送する際、Journalを使わずCommitを再実行すると外部Git操作が重複する。106行は成功配送であり拒否後の再送を代替しない。|src/runtime/remote-cancel-production-host.ts:1576; src/runtime/remote-cancel-production-host.ts:1606; tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:399; spec/requirements/04-workflow.md:190: 読取照合
- CASE|tests/integration/awop-07-12-r6-production-entrypoint.test.ts|31|残す|post-Revert確認の配送が失敗した後に再起動してもoutboxから再送できなければ、外部操作は完了していても確認が失われる。Finalizer Result再送は別のoutbox・配送経路である。|src/runtime/remote-cancel-loop.ts:120; tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:208: 読取照合

## Findings

- 報告（未検証）: 手動統合の実Gitテストは認証済みとして作った受信メッセージと注入された検証器を使う。実際の認証処理や既定のinstalled hostによる検証器生成まで検証したものではない。installed hostは指定された検証器を条件付きで渡す（src/runtime/remote-cancel-production-host.ts:1292）。
- 報告（未検証）: Finalizerのinstalled compositionはFinalizer transportとproduction loopを構成する（src/runtime/remote-cancel-production-host.ts:1576, 1606）。配送拒否後の再送テストはCommit呼出しが1回であることを確認する。
- 報告（未検証）: 削除可の判定は、残る79行のテストが型検査対象であり続けることを前提とする。
- 報告（未検証）: package.json:15と:23、および.github/workflows/ci.yml:87から、通常のnpm testとIntegration実行は別である。今回は読み取りのみでテストを実行していない。

## Follow-up

- なし
