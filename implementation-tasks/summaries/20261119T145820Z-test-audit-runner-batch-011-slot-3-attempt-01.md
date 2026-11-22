# test-audit-runner-batch-011 実行Summary

- Task: test-audit-runner-batch-011
- Worker: slot-3
- Attempt: 3ebebd7d-78ea-4968-b1be-73da675c0abb
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T14:58:20.413Z

## 実行結果

独立した静的監査の結果、5ファイルに16宣言・16登録テストを確認。一次分類はA=16、B=C=D=E=F=U=0。ループはテスト登録ではなくテスト本体内で実行されるため、CODEX／CLAUDE_CODEの反復は登録件数を増やさない。Aは重要な契約・安全性・利用者フローを検出するという判断であり、全リポジトリで同一検出能力の代替が存在しないことを証明したものではない。実行状態と価値は重なりうるが、CI上の除外を根拠とするDは確認されなかった。

## 変更Path

- なし

## 検証

- 静的読取: 対象5ファイル、package.json、.github/workflows/ci.yml、関連正式Ticket: 16宣言、16登録テストを確認。テスト実行、外部接続、ファイル変更なし。

## Findings

- 報告（未検証）: CI: package.json:15-16,21-23 は通常のnpm testをunit等に限定し、integrationは別コマンドで全integrationファイルを収集する。.github/workflows/ci.yml:17-19,72-95 はmacOS ARM64でcompile後にintegration全体を実行し、skipを許容しない。worker-boundary:218 のdarwin条件はこのCIでは成立する。各分類は静的な実行可能性の判断であり、CI実行成功の証拠ではない。
- 報告（未検証）: tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts:165 A — CODEX、CLAUDE_CODEを1登録内で反復。list表示の着手可否・拒否理由、明示receiveの成功、read→claim順序およびowner/runner束縛を確認。実Control Planeではなくfetch stub。Ticket AWOP-09-22-C2:25-40の利用者フローに対応。
- 報告（未検証）: tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts:262 A — cross-project拒否応答をshellがREJECTEDと理由のみで表示し、tasksを出さない。認可判定自体はstubであり、サーバーの越境認可を検証していない。
- 報告（未検証）: tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts:303 A — 応答中にsession IDが変化した場合、終了コード1、stdoutなし、安全なエラーを確認。名称のdisconnectとは異なり、実際はsession置換。
- 報告（未検証）: tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts:217 A — 1登録内でCODEX、CLAUDE_CODEを反復。テスト用VM host portからingress、永続journal、coordinatorへ部分結果と判断要求を配送し、重複抑止・停止・継続禁止を確認。実Gitと子プロセスを使うが、実Guestや認証済みCLI E2Eではない。AWOP-09-22-C3-D0:26-44がこのproducer経路を要求。macOS以外ではskipされるがCI macOS条件下ではskipされない。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:66 A — Finalizer JSONの位置引数と--command-jsonのparse、およびCLI操作への委譲・出力を確認。CODEX、CLAUDE_CODEの反復はclientを入力に使用せず、同じ検証を2回行うだけで両CLI差異の証拠ではない。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:103 A — CLIがcommandと異なるoperationIdのFinalizer結果を拒否し、stdoutを出さず安全なエラーを返す。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:209 A — CODEX、CLAUDE_CODEを1登録内で反復し、shell claimの束縛、worker通知、明示Finalizer成功、判断要求後の停止とFinalizer拒否を確認。注入されたclaim・通知・Finalizerであり実サービス接続ではない。AWOP-09-22-C3:29-48参照。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:360 A — operationId不一致のclaimを拒否してclaimを保存せず、未束縛Finalizerを拒否する。タイトルにcross-Taskとあるが、このテストは束縛済み状態で異なるtaskIdのFinalizerを実際には試していない。別のcross-task確認は同ファイル:792-806。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:429 A — ファイルを介した別state instanceによるclaim/session復元、進捗・完了通知、Finalizer bridge、decisionPendingとWAITING保存を確認。名称はprocess間だが実際の別OSプロセスは起動しない。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:516 A — 構造化判断からsession・operation・repository scopeを持つWAITING eventを投影し、再生時の重複送信抑止とjournal保存を確認。transportはstubで実認証は検証しない。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:596 A — WAITING送信失敗後もjournal、decisionPending、理由を保持し、replayで送信する復旧を確認。実プロセス停止の検証ではない。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:667 A — CODEX、CLAUDE_CODEを1登録内で反復。共有ファイルを介し、稼働中hostのreplay loopが別shell stateによるWAITINGを送信することを確認。shellは同一OSプロセス内の呼出しであり、実プロセス間競合の証拠ではない。
- 報告（未検証）: tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:745 A — CODEX、CLAUDE_CODEを1登録内で反復。store未注入shellがファイルからclaim/sessionを復元し、Finalizer bridge成功と別taskの拒否を確認。実際には同一OSプロセス内の複数呼出し。
- 報告（未検証）: tests/integration/awop-10-05-c0-runner-reauth-credential.test.ts:46 A — credential generation mismatchでdispatchせず切断し、同一runnerでcredential更新・新session接続後のdispatchを確認。AWOP-10-05-C0:20-37に対応。store.operationsの厳密な順序assertionは実装詳細に敏感だが、テスト全体の回復・拒否価値とは分けて評価。
- 報告（未検証）: tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts:38 A — 実Git repositoryでbranch、canonical path、HEAD形状、clean/dirty、および2回の内容変更によるdigest変化を検証。名称の「Git mutationなし」は、操作前後のGit状態比較やmutation呼出し不在を直接assertしていない。AWOP-10-05-C1:20-40の観測要件に対応。
- 報告（未検証）: tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts:99 A — 実Git観測とhash-object失敗stubを組み合わせ、hash失敗時のfail-closedとGitで確認した削除のdirty digestを確認。両assertionは異なる障害・入力境界を扱う。
- 報告（未検証）: 動的登録パラメータ: 5ファイルにtest登録を生成するループはない。本体内反復はc2:201、worker-boundary:220、coordinator:77,210,668,746の全てが[CODEX, CLAUDE_CODE]。coordinator:726のattempt=0..19は待機pollでありケース登録ではない。反復中のassertion失敗は後続反復を止める。

## Follow-up

- BまたはEへの変更を提案する場合は、各候補について同じ入力境界・観測結果・障害を検出する具体的な代替テストと、削除後に残る実境界保証を追加照合する。
- 提示されたbaseline ceec19caf5a86c11c8bd5c9709473338aa5586aeに対する現在HEADと差分は、この環境で利用可能な読取ツールから確認できなかった。後続変更の有無は未検証。
