# rust-runner-user-operation-port-audit 実行Summary

- Task: rust-runner-user-operation-port-audit
- Worker: slot-1
- Attempt: 3e50b28b-95e2-498b-8554-bcf847a48b29
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:33:34.797Z

## 実行結果

指定コミットを静的に比較した。unregister は両方で無効、app uninstall は別経路として存在する。Rust には TypeScript CLI にないキャンセル cleanup の再試行経路がある。残る操作には双方の実装経路を確認したが、producer から consumer までの比較が未完了のため、機能同等性や追加の欠落は確定していない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両コミットを確認。ローカルの committed object のみを静的に参照した。
- git show / git grep on the declared Runner source scope: 対象エントリポイントと一部の IPC・consumer を確認。実行、サービス接続、テスト、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 確認済み・両方で無効: TypeScript の unregister は構文解析後に production operation が必ずエラーを投げる（84ab9b8:src/runtime/cli.ts:166, 743, 924）。Rust も引数確認後に unavailable を返す（f25d5bc:crates/awop-runner/src/main.rs:294）。これを app uninstall の欠落とは扱えない。TypeScript の app action は別の uninstall composition に入り（84ab9b8:src/runtime/main.ts:1548、src/runtime/runner-app-uninstall.ts:35, 85, 101）、Rust も別の uninstall_installed に入る（f25d5bc:crates/awop-runner/src/main.rs:537）。双方の削除・復旧手順の同等性は未確認。
- 報告（未検証）: 確認済み・操作差: Rust は task retry-cancel-cleanup を受け付け、対象の recovery、project、client とリモート CANCELED 状態を確認して installed cleanup を実行する（f25d5bc:crates/awop-runner/src/main.rs:334、runtime/task_cli.rs:47, 90, 283）。TypeScript の task parser は answer、finalize、list 以外を claim parser に渡し、claim parser は receive と resume のみを受け付けるため、この CLI 操作は存在しない（84ab9b8:src/runtime/cli.ts:526, 703）。これは Rust 側の追加であり、TypeScript から Rust への欠落ではない。
- 報告（未検証）: 確認済み・start の基本経路: TypeScript は start で installed service を起動して started を返し（84ab9b8:src/runtime/runner-local-control.ts:69）、Rust も start_installed を呼び同じ status を返す（f25d5bc:crates/awop-runner/src/main.rs:259, 462）。失敗条件全体の同等性は未確認。
- 報告（未検証）: 確認済み・登録 status と reauthenticate の入口: TypeScript は登録状態と credential の有無で status を返し、reauthenticate を client に渡す（84ab9b8:src/runtime/cli.ts:144, 146, 823）。Rust は status を registration_status に、reauthenticate を cli_pairing に渡す（f25d5bc:crates/awop-runner/src/main.rs:323, 492, 519）。認証更新中の active service、session 切替と失敗復旧の比較は未完了。
- 報告（未検証）: 確認済み・active service IPC と watch: TypeScript の installed service は bridge を構成し、watch は claim と認可を確認して継続的に frame を送る（84ab9b8:src/runtime/remote-cancel-production-host.ts:2024, 2041、src/runtime/runner-cli-bridge.ts:92）。Rust の CLI は Unix socket に送り（f25d5bc:crates/awop-runner/src/main.rs:428、runtime/status.rs:46, 116, 145）、service は watch request を受け、claim を検査しながら frame を送る（runtime/status.rs:547、runtime.rs:893）。これは双方に経路があるという確認であり、stream の全障害条件の同等性を示さない。
- 報告（未検証）: 確認済み・answer、manual finalize、resume、conversation の service 側入口: TypeScript bridge は操作を execute に渡し、CLI composition は answer と finalizer を coordinator に接続する（84ab9b8:src/runtime/runner-cli-bridge.ts:126, 154、src/runtime/cli.ts:193, 199, 864, 877）。Rust は同じ active service の request loop で answer、finalize、conversation、task claim を分岐し（f25d5bc:crates/awop-runner/src/runtime.rs:950, 960, 1006, 1060, 1103）、manual finalizer は current claim と認可済み queue を確認する（runtime/installed_finalizer/manual.rs:37, 73, 97）。TypeScript 側の実際の finalizer 権限・delivery と Rust 側の結果照合の詳細比較は未完了。
- 報告（未検証）: 確認済み・conversation の入口: TypeScript は conversation を supervisor に接続する（84ab9b8:src/runtime/cli.ts:169, 837）。Rust は chat と conversation を IPC に送り、接続中かつ conversation ready の場合に conversation_cli::run を呼ぶ（f25d5bc:crates/awop-runner/src/main.rs:347, 428、runtime/status.rs:94、runtime.rs:1060）。chat の create・continuation、結果 polling と障害時の挙動を双方の producer・consumer で比較する作業は残る。

## Follow-up

- 残る静的監査として、reauthenticate の active session 更新、resume と cleanup の復旧、watch の切断・終了、answer と finalizer の送信・結果配送、chat と conversation の各 producer・consumer を両コミットで照合する。現時点の調査を全対象の機能同等性や全リポジトリの認証結果として扱わない。
