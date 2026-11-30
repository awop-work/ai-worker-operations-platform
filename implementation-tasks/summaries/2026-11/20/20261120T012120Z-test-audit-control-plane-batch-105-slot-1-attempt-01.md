# test-audit-control-plane-batch-105 実行Summary

- Task: test-audit-control-plane-batch-105
- Worker: slot-1
- Attempt: f0621403-3ca5-4056-8327-457d37e3d871
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:21:20.013Z

## 実行結果

静的調査の結果、対象には test 宣言15件、Node testの登録ケース15件がある。ループはすべて各テストの内部であり、追加ケースを登録しない。主分類は A 13、C 1、U 1、B/D/E/F 0。全件について以下に根拠と検出対象を記載する。基準コミットは coordinator 提供の 926772ffe2e8b13644de942190671860012db6c7 であり、今回の読み取りのみでは現在のHEADとの一致は独立検証していない。

## 変更Path

- なし

## 検証

- 静的調査: 対象テスト全体、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled-test runnerおよびDB gate filter、対象要件・正式Ticketを閲覧: 15宣言・15登録ケースを確認。テスト内部のループは合計85反復（24+9+10+7+20+8+7）で、別途登録されるテストではない。テスト実行・外部接続・ファイル変更は行っていない。

## Findings

- 報告（未検証）: 前提・実行範囲: 以下の行番号はすべて control-plane の tests/unit/awop-06-06-waiting-lease-release.test.ts。spec の requirements/06-task-assignment.md:82 と implementation-tasks/06-task-assignment/tickets/AWOP-06-06.md:23 に、停止後の枠解放、Claim・Reservation保持、受領制限、実行中Taskの継続が定められている。Aは検査対象となる安全境界・重要フローの評価であり、他の全テスト群を完全に調べて唯一性を証明したという意味ではない。
- 報告（未検証）: CI: .github/workflows/ci.yml:18-39 のPRおよび手動実行の check は RUN_DATABASE_INTEGRATION=0 で npm run check を呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125 から、本ファイルはコンパイル後に通常テストとして収集される。scripts/quality/database-gate-test-paths.ts:11-13,126-152 のDBゲート除外は integration のみを対象とし、同名の unit ファイルを除外しない。途中のビルド等が成功しCIジョブが実行されることが前提で、実際のCI結果は見ていない。分類上の価値と実行状況は独立しており、理論上重なり得るが、Dを示す未実行条件や無意味なアサーションは確認していない。
- 報告（未検証）: 259「authoritative waiting state rejects mismatched lease, execution, session and owners」 A: 有効状態を先に確認し、不整合な権威状態ではnullを返す境界を検出。登録1件内の24反復: executionのproject/task/claim/runner/generation/status、leaseのproject/task/claim/runner/session/generation/status、released時刻欠落、held時刻存在、旧sessionのrunner/generation、runner owner空、task assignee空、再接続sessionのrunner/generation/status/closed/旧session同一。
- 報告（未検証）: 296「authoritative waiting state accepts a current reconnected session after restore」 A: 旧generationの無効化Execution・解放Lease・閉鎖Sessionから現generationの新Sessionに復帰し、resumableになる回復経路を確認。
- 報告（未検証）: 318「classifies waiting responsibility and permits only a non-resumable other-user wait」 A: 他者待ちかつ解放済み・非競合なら受領可能、責任分類の既定値も確認。登録1件内の拒否9反復: resumable、assignee action、system action、same requester、same Runner owner、supervisor action、held Lease、conflict、missing conflict decision。それぞれ拒否と対応理由コードを検査。
- 報告（未検証）: 414「rejects each malformed safe-stop proof」 A: 無効証拠のパース拒否を検査。登録1件内の10反復: projectId/taskId/commandId/operationId/resultId/executionId/runnerSessionIdが空、resultSequence/restoreGenerationが負、stopがSTOP_REQUESTED。
- 報告（未検証）: 431「does not free a Lease or a heavy slot before a complete stop acknowledgement」 A: 未完了ACK時にLease保持・枠占有、offline拒否、正常ACKとproofの変換、COMPLETED内stop受理、文字列拒否、混在実行の枠数とHELD/RELEASED別の空き判断を検査。
- 報告（未検証）: 488「the scheduler keeps a different running Task alive while a paused Task becomes resumable」 A: 別Task稼働中は強制停止せず継続し、稼働中Taskがなければ待機Taskの再開を優先する判断を検査。
- 報告（未検証）: 507「releases only the stopped WAITING Lease and retains Claim and Reservation」 A: モックtransactionで停止後のLease解放、version増加、ClaimとReservation保持、HELD/version条件、再送時ALREADY_RELEASEDを検査。実DBの原子性や並行競合をこのフェイクだけで証明するものではない。
- 報告（未検証）: 534「does not accept a safe-stop result from an older Execution」 A: 古いExecution等に紐づくproofをSTALEとして拒否し、Lease状態・versionを保持する。
- 報告（未検証）: 555「rejects mismatched or unsafe persisted proof without writing the Lease」 A: 永続化されたcommand/resultの不一致や失敗に対するエラーとLease未更新を検査。登録1件内の7反復: commandId相違、command generation相違、commandKindとresultId双方相違、result operationId相違、result generation相違、resultSequence相違、FAILED status。3番目は二つ同時に変更しており個々の独立検出までは証明しない。
- 報告（未検証）: 591「the Queue repository delegates release through its server clock」 U: 呼出側の過去日時を上書きしてサーバー時計で解放した結果・状態を確認するが、この調査範囲では当該時計の信頼境界の要求または同一入力・観測結果をカバーする代替テストを確定できない。
- 報告（未検証）: 606「lost or incomplete stop acknowledgement leaves the transaction untouched」 A: STOP_REQUESTEDをACK不足として拒否し、Leaseの状態・時刻・versionが変化しないことを確認。
- 報告（未検証）: 629「Lease release and its Queue caller rethrow the same issued error」 C: 内部発行したErrorオブジェクトをモックのDB読取から投げ、releaseとQueue委譲が同一インスタンスを再送出するという内部エラー同一性を検査する。コードやcodeの維持自体とは異なる、低価値な参照同一性への依存。src/control-server/task-assignment/queue/waiting-lease-release.ts:540-542 参照。
- 報告（未検証）: 642「invalid Claim, Execution or Lease subjects and state do not release the Lease」 A: subject・generation・状態が不正ならSTALEかつ更新しない検査。登録1件内の20反復: claimのprojectId/taskId/runnerId/restoreGeneration/status/releasedAt、executionのprojectId/taskId/claimId/runnerId/runnerSessionId/restoreGeneration、leaseのprojectId/leaseId/taskId/claimId/runnerId/runnerSessionId/restoreGeneration/releasedAt。
- 報告（未検証）: 659「result bridge rejects mismatched subject and unsafe outcome without querying or writing」 A: Result bridgeが不一致や失敗結果をnullとして早期拒否し、Task検索・Lease更新を行わない。登録1件内の8反復: command projectId、result projectId/commandId/operationId/executionId/runnerSessionId/restoreGeneration/resultStatus。
- 報告（未検証）: 680「result bridge fences stale execution, claim and lease before writing」 A: bridge入力後の古い永続状態をSTALEとして拒否し、Lease未更新・HELDを確認。登録1件内の7反復: execution taskId/runnerSessionId/restoreGeneration、claim runnerId/restoreGeneration、lease leaseId/version。
- 報告（未検証）: B・Eは代替テストの入力境界・観測結果・検出故障の一致が必要だが、本調査では一致を確定した組合せはない。対象はunitであり、Eの高コストな実境界テストではない。Fについても互換性や動的参照を含む廃止・到達不能の証拠はない。

## Follow-up

- 591の時刻上書きについて、正式要件または同一境界・同一観測結果の代替テストを確認できればUを再分類できる。
- ベースラインと現在の実際のHEADの一致は独立確認していない。統合時に対象スナップショットを確認する。
