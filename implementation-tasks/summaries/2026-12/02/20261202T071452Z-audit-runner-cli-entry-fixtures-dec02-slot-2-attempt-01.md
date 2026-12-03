# audit-runner-cli-entry-fixtures-dec02 実行Summary

- Task: audit-runner-cli-entry-fixtures-dec02
- Worker: slot-2
- Attempt: c0d5b09f-4e42-48a6-bcd7-9aef78df6732
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T07:14:52.437Z

## 実行結果

指定された5旧ソースの製品側の担当と呼出経路、および指定4資料に記録された比較結果を照合した。旧試験の各検査はフィクスチャの性質を示すが、親CLIの実DBを通る一連の動作や5ソース全体の移植同等性を証明するものではない。指定読取範囲には試験からimportされるフィクスチャ実装と詳細な過去結果のTSVが含まれないため、その実行経路と条件別結果は未確認。

## 変更Path

- なし

## 検証

- 指定読取範囲のソースおよび4移植資料の静的照合: 実施。再ビルド、テスト、ネットワーク接続は行っていない。

## Findings

- 報告（未検証）: 旧試験 tests/integration/parent-cli-task-gate/parent-cli-production-entry.test.ts:105 は判断待ちの実行試験ではなく、判断回答行を親行より先に削除するフィクスチャのテーブル順序の検査。:226 は makeParentCliProductionWaitingSafeStopResult が INTERRUPTED、started=true、SAFE_STOP 等を返すことの検査であり、実プロセス停止や送信成功の証拠ではない。:243 は会話証跡の件数SQLのテーブル関係を正規表現で検査し、実際の件数を測っていない。:266 は空設定で両クライアントを UNEXECUTED とし、接続情報を出さず missingLinks を報告する検査であり、DBゲートの成功を示さない。
- 報告（未検証）: task-execution-contract: src/execution/task-execution-contract.ts:332,500,528 は停止結果の型、開始済み結果の生成、キュー結果の正規化を担当する。製品の src/execution/task-execution.ts:170,727 が利用する。旧試験:226 の形は型と許可理由に対応し、Rust crates/awop-runner/src/transport/task_result.rs:135 は対応する値を検証する。ただし、同じ入力の両版比較や判断待ち時の実停止・配送は、指定資料から確認できない。
- 報告（未検証）: git-finalizer: src/finalizer/git-finalizer.ts:646 はGit操作の実行と再実行判定を担当し、src/runtime/remote-cancel-production-host.ts:1382,1562 および手動ブリッジ:1749 から到達する。runner-finalizer-results.md は模擬Git・GitHub応答による900条件を記録し、コミット494条件中20条件、PR作成250条件中8条件で返答差、push156条件では差なしと報告する。特にPR作成成功直後の確認エラーでは旧版が未確定を保存し、Rustは失敗を保存する条件がある。実GitHubやStagingでの操作の証拠ではない。旧試験:226 の SAFE_STOP はFinalizerの SAFE_STOPPED と別の結果である。
- 報告（未検証）: cli-task-transport: src/runtime/cli-task-transport.ts:293,606 は受領、一覧、判断回答のHTTP要求と応答検証を担当し、src/runtime/main.ts:1053 および src/runtime/remote-cancel-production-host.ts:2055,2082 で生成される。Rust crates/awop-runner/src/transport/cli_task_read.rs:292,339 も受領・再開と現在の通知に紐づく回答を送る。runner-task-http-responses.md は安定セッション2,090条件で一致、交代中290条件で送信前・応答処理前の検出時点に差を記録する。通信相手は試験用で、実DBや一時接続経路は対象外。
- 報告（未検証）: finalizer-transport: src/transport/finalizer-transport.ts:146,158,169,207 は命令検証・Finalizer呼出し・結果送信と送信済み記録を担当する。製品では src/runtime/remote-cancel-production-host.ts:1576 が構成し、src/runtime/finalizer-production-loop.ts:87,119,137 がセッション付き命令を送り、ACCEPTEDまたはDUPLICATE後に通知済みとする。runner-finalizer-results.md は保留結果の送信拒否時、旧版がその周回を打ち切り、Rustが次の結果も試みる差を記録する。旧メールボックスの未読結果をRustで同じ方法で回収できないことも同資料に記載される。:226 の試験用停止結果や:243 の証跡件数をこの経路が実行した証拠ではない。
- 報告（未検証）: transport-session-protocol: src/transport/transport-session-protocol.ts:164,251,351 はスコープ・メッセージの検証とheartbeat生成を担当し、src/transport/transport-session.ts:368,662 と src/execution/runner-task-ingress-parsing.ts:612 が呼ぶ。runner-heartbeat-and-lease.md は時計を揃えた410条件で時刻・状態が一致した一方、送信直列化と通常の204以外の成功応答で差を記録する。実ネットワークでの配送順や並行DB書込みは未検証。
- 報告（未検証）: 判断待ちについて runner-route-wiring.md は旧Control PlaneとRustの通知判定158条件がDB書込み前まで一致したと記録する。保存後の同時通知・既存行との衝突、親CLIから回答・再開までの成立はその比較では確定しない。旧試験:266 の missingLinks はその未実行ゲートの報告内容の検査である。
- 報告（未検証）: 指定された4資料は過去の比較結果を記述するが、旧試験:105,226,243,266 の各テストが5旧ソースごとに実行されたことを示す記録は、指定読取範囲内では確認できなかった。テストから参照される parent-cli-production-entry と fixture の実装、および資料が参照する条件別TSVは読取範囲外のため、注入点や各テストの実行履歴を断定できない。

## Follow-up

- 各旧試験から注入先までを確定するには、tests/integration/parent-cli-task-gate/parent-cli-production-entry.ts と parent-cli-production-fixture.ts、および関連する過去結果TSVを読取範囲に追加する必要がある。
- 実DBを含む親CLIの判断待ち・安全停止・証跡件数・回答後再開の成立は、該当する過去の実行結果を提示するか、別途許可された検証で確認する必要がある。
