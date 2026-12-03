# g1-runner-cli-report-review 実行Summary

- Task: g1-runner-cli-report-review
- Worker: slot-1
- Attempt: feacd08f-1024-42db-8740-db2498263d13
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T07:06:20.241Z

## 実行結果

指定コミットの Rust service には、ライブセッションへ CLI availability report を送る producer が見当たらない。provider 設定やローカル検査だけでは report は投入されない。受信 readiness の同期は別経路で実装されているが、実機状態とサーバー側の挙動は確認していない。

## 変更Path

- なし

## 検証

- 指定コミットに対する git show / git grep / git ls-tree: 宣言された Runner 読取範囲を静的調査。テスト、実装、外部接続、実機アクセスは行っていない。

## Findings

- 報告（未検証）: 観測: crates/awop-runner/src/main.rs:565-625 は保存済み provider を読み、通常の service を serve_installed_with_analysis に渡す。runtime.rs:666-703 の両分岐は serve_inner に入る。main.rs:397-417 の Node bridge は service を対象外としており、通常の Rust service が旧 TypeScript lifecycle の reporter を呼ぶ根拠にはならない。xtask/src/assemble.rs:195 は Rust runtime を配布物に配置する。
- 報告（未検証）: 観測: Rust 内の CLI 検査は cli_adapters/availability.rs:24-125 にある。絶対 PATH 上の実行可能ファイルを選び、--version の成功後に Codex は login status、Claude Code は auth status を実行する。成功は READY/AUTHENTICATED、実行ファイル不在は NOT_INSTALLED、認証コマンドの通常の非ゼロ終了は NOT_AUTHENTICATED、その他は UNAVAILABLE/UNKNOWN。全体に 5 秒の中断期限と各プロセスの制限があり、停止確認不能はエラーとして扱う。実際の PATH、認証状態、プロセス終了の結果は不明。
- 報告（未検証）: 観測: この検査の呼出元は runtime/status.rs:246-307 の ai-agent status/check と cli_adapters/mod.rs:384-420 の会話実行前であり、いずれもセッション report の送信ではない。ai-agent set は設定を保存し restartRequired を返すだけである（runtime/status.rs:270-283）。Rust crate の CLI_AVAILABILITY_REPORT 等の検索でも送信 producer は見つからなかった。
- 報告（未検証）: 観測: Rust watchdog は runtime.rs:1207-1225 で起動し、HeartbeatPort は同一 session を確認して send_heartbeat を呼ぶ（runtime.rs:473-504）。transport/message.rs:1091-1124 の payload は heartbeat または task lease で、CLI availability を含まない。
- 報告（未検証）: 観測: 旧 TypeScript producer は src/runtime/remote-cancel-production-host.ts:959-970 で、設定 provider と readAvailability を持つ supervisor を reporter に接続する。src/runtime/cli-adapters/cli-availability-report.ts:146-193,221-241,280-290 は両 provider の entries を作り、READY/AUTHENTICATED を AVAILABLE、未導入・未認証を対応する NOT_CONFIGURED、未設定 adapter を CLI_CONFIGURATION_MISSING、それ以外を UNKNOWN に変換する。同ファイル:323-363 は session の変化を確認して送信し、同一 session の同一 report を重複送信しない。src/runtime/main.ts:721-750,762-773 は接続・再接続時に検査して報告し、その後 5 秒ごとに保存済み結果を再送試行する。src/transport/transport-session.ts:635-649 と task-transport-http.ts:408-423 が専用 message を運ぶ。
- 報告（未検証）: 観測: receipt readiness は CLI report とは別。runtime.rs:1385-1420 では接続済み session と task host 等が成立した場合に SessionReceipt と SessionLane を作る。commands.rs:381-390 は idle 中の claim 前に reconcile を呼び、runtime.rs:299-345 は recovery と再実行安全性を確認した後に availability を reconcile し、check_task_receipt を行う。heartbeat 自体が reconcile を呼ぶわけではない。task host 不在などで lane を作れない場合、この経路が動くとは言えない。
- 報告（未検証）: 観測: availability.rs:145-205,233-275 は登録・session/generation・credential・非空の binding と Git identity を確認し、各 binding に CompleteSetup、続いて live session を付けた Reconcile を送る。全 binding が AVAILABLE + ENABLED + READY で、途中の authority が変わらない場合に限り受信を承認する。check_task_receipt はローカル authority を再確認し、失敗時に閉じる（同:54-87）。
- 報告（未検証）: 観測: PAUSED + ENABLED は manual pause と同義ではない。availability.rs:280-302 の整合性検査は、この組合せを一律には拒否しないが、理由などによっては拒否する。いずれにせよ confirm の AVAILABLE + ENABLED + READY 条件を満たさないため受信承認は得られない。MANUALLY_PAUSED は別途 MANUAL_PAUSE を要求し、暗黙の resume は行わない。
- 報告（未検証）: 提案: 最小修正は Rust の共通 live-session service に advisory report producer を接続し、既存の限定 probe 結果を旧 transport と同じ二 provider の安全な projection に変換して、既存の session identity・digest・認証・stale-session 検査を使う専用 message として送ること。接続・再接続時の検査、session 変更後の再送、失敗時の bounded retry を扱い、heartbeat や task receipt の安全性を阻害しない。通常の installed service と host 有無の両分岐を含む共通入口に置く。probe の停止確認不能を成功や AVAILABLE に変換しない。
- 報告（未検証）: 未解決: 指定範囲外の正式要件・protocol 実装・Control Plane は調査していないため、wire DTO の具体的 API、サーバーが PAUSED + ENABLED を返す原因、report と readiness のサーバー側関係、実際のインストール artifact やライブ session の状態は確定できない。提案の実装時には固定 protocol contract と正式要件を確認し、通常の配布入口、再接続、失敗・停止、両 provider と PAUSED + ENABLED を対象に局所検証が必要。

## Follow-up

- なし
