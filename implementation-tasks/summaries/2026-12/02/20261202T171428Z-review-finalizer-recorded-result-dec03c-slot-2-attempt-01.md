# review-finalizer-recorded-result-dec03c 実行Summary

- Task: review-finalizer-recorded-result-dec03c
- Worker: slot-2
- Attempt: 79367c37-7ab4-40a2-9246-eadc4740d6d1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:14:28.627Z

## 実行結果

固定版のソースと既存実測を読み取り照合した。監査なしの成功、保存済み結果の検査、後続段階の条件は確認できたが、監査と結果が不一致の保存状態を両版で比較した実測と、Control Planeを通した未確定結果の再観測は確認できなかった。今回、実験やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git show 26d9455 および git show 81a55d6、指定範囲の既存実測記録の読取: 読取による照合を実施。テストの再実行や新規実験は行っていない。

## Findings

- 報告（未検証）: 【監査なしの成功】旧26d9455の src/control-server/workflow/finalizer/finalizer-safety-audit.ts:594-639 は監査入力を事前検証するがappendせず、妥当なGit成功を返す。tests/unit/awop-04-13-finalizer-audit-continuation.test.ts:180-249 は監査を作らずCOMMIT、PUSH、DRAFT_PRへ継続することを確認しており、docs/migrations/rust/2026-11-30-parity/legacy-suite-results.tsv:264 に2件成功の既存記録がある。Rust 81a55d6の crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:383-404,449-519 は監査イベントの存在を成功判定に要求せず、保存済み結果の整合性と成功状態で進む。既存のRust DB試験は3段階の継続を確認しているが、旧試験と同じ監査なし条件の直接比較までは示していない（docs/migrations/rust/2026-11-30-parity/finalizer-and-restore-tests.md:7-22）。
- 報告（未検証）: 【監査と結果の不一致】旧 finalizer-safety-audit.ts:606-616 は操作前にUNKNOWNとして監査入力を検証し、:634-639 は返された結果を別途検証するが、監査イベント自体は保存しない。statusとresultStatusの不一致、成功時のSHAやPR番号不足、PUSHのSHA不一致は:354-397で拒否または不明扱いとなる。Rust runner_workflow_finalizer_queue.rs:349-399 は命令、保存結果のID・digest・statusを照合し、不整合なら拒否または待機する。これは既存監査レコードとの照合を意味しない。監査イベントと保存済みGit結果が食い違うDB状態を両版に与えた直接実測は、確認した記録にはない。
- 報告（未検証）: 【未確定の再観測】旧 unit test :252-297 はUNKNOWNで後続を止め、監査を追加しないことを確認する。Rust queue.rs:391-400 は非成功結果を待機とし、runner_workflow_finalizer_recovery.rs:41-50,128-138 は成功結果のみ保存済み継続の対象とする。既存のControl Plane DB試験には期限切れ再取得後に不明な結果を維持する成功記録があるが（finalizer-and-restore-tests.md:7-16）、不明から成功への同一条件の両版比較は確認できない。別境界のRunner実測では、PR作成直後の認証エラー後、旧Runnerは同じ操作IDの再試行で作成済みPRを再観測して成功し、Rust Runnerは保存済みエラーを返した。これはControl Plane固定版の直接実測ではない（docs/migrations/rust/2026-11-30-parity/runner-finalizer-results.md:3-12）。
- 報告（未検証）: 【後続のPUSH・PR条件】旧 finalizer-push-pr-sequencing-contract.ts:565-595,635-711,714-750 は、PUSH前に一致する成功COMMITと内容一致を、DRAFT_PR前に一致する成功PUSHと内容一致を要求し、各自動設定も確認する。Rust queue.rs:449-485,494-518 は成功COMMITのSHAでPUSHを作り、remoteHeadShaの一致後にDRAFT_PRを作り、PR結果のSHAも照合する。手動開始では browser_finalizer_start.rs:220-281 が先行命令・結果のID、digest、成功、branchとSHAを照合する。既存実測では設定一定の8条件は停止段階が一致する一方、先行段階完了直後の設定変更6条件では同一呼出し内の処理段階が異なり、Rustが待機後に再呼出しされる条件では一致した。実Git送信や実トランザクション間の変更可視時刻は未測定（finalizer-and-restore-tests.md:31-43、finalizer-settings-by-stage.tsv）。
- 報告（未検証）: 【照合の限界】Rust側の結果パーサーや結果配送の実装本体は指定読取範囲外であり、その内部の全検査やDB mutation全体を独立に検証していない。既存実測のRunnerソースも直接読まず、指定された移植記録を根拠としている。

## Follow-up

- 優先度1：同じ操作IDでUNKNOWNを保存した後、再観測で成功が得られるCOMMITまたはDRAFT_PRの入力と、両Control Planeの配送・再開経路を含む実測を用意する。保存結果、後続命令数、Git変更回数を比較する。
- 優先度2：成功結果に対して監査なし、対応監査あり、監査の操作IDまたは結果が不一致の3状態を用意し、両版の結果受理と後続命令を同じ境界で比較する。旧版では監査保存自体が無効である点を前提に扱う。
- 優先度3：COMMIT完了直後のPUSH設定変更とPUSH完了直後のPR設定変更について、実DBの別トランザクションで変更時刻を制御し、初回の後続命令発行と再起動後の保存状態を比較する。
