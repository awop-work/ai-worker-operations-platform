# rust-runner-r4-r5-local-validation-review 実行Summary

- Task: rust-runner-r4-r5-local-validation-review
- Worker: slot-1
- Attempt: 745f4822-9a27-4eaa-ba0a-44367a8e035a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T06:45:10.160Z

## 実行結果

R4 と R5 の旧実装、Rust 側の接続点、検証境界を読み取りで照合した。実装・テスト実行・外部接続は行っていない。

## 変更Path

- なし

## 検証

- ローカルソースと指定文書の読み取り: 実施。テストの pass/fail は実行結果ではなく、各テストの期待条件として整理した。

## Findings

- 報告（未検証）: 【共通の根拠】spec の docs/migrations/rust/feature-inventory.md:205 は Runner の公開 CLI と常駐経路を、同:212-213 は R4／R5 の旧実装を割り当てている。docs/migrations/rust/compatibility-matrix.md:22 は Journal v1、Checkpoint v2、再接続、Git 結果不明の新旧互換を R1／R4／G1 の境界としている。
- 報告（未検証）: 【R4・観察】主な旧入力は src/repository/task-worktree-lifecycle.ts、task-worktree-git.ts、git-operation-reconcile.ts、src/finalizer/git-finalizer.ts、src/recovery/reconnect-reconcile*.ts、src/cancel/remote-cancel-runtime-state.ts と src/runtime/{finalizer-production-loop,remote-cancel-loop,remote-cancel-production-host}.ts。Worktree の発行・観測、Git 操作結果の照合、Finalizer、取消し後の整理と再接続を対象にする。
- 報告（未検証）: 【R4・Rust 接続点】crates/awop-runner/src/repository/mod.rs:1 は identity のみを公開する。state/{journal,checkpoint,legacy_codec}.rs は保存状態の読取・検証の接続点、runtime/{commands,result}.rs と execution/ingress.rs は認証済み command／cancel と結果再送の接続点。runtime/execution.rs:241 は Worktree identity が検証できなければ worktree-boundary-unavailable で開始を拒否する。これらの存在だけでは Worktree lifecycle、Git／Finalizer、再接続照合の移植完了を意味しない。
- 報告（未検証）: 【R4・検証境界】tests/unit/task-worktree-prepare-outcomes.test.ts は既存 branch、発行済み Worktree の欠落、root の置換・不確実性で Git 変更や実行境界の発行を止める条件を持つ。tests/unit/awop-05-09-reconnect-reconcile.test.ts:412,482,607,637,792 は identity・世代・Git 観測の一致後に限る再開、不完全な観測での待機、取消し整理のフェンスと明示 retry を扱う。tests/unit/awop-05-06-crash-recovery-faults.test.ts と awop-09-19-c11-finalizer-production-session.test.ts は障害・再送の参照先。互換性台帳が挙げる tests/finalizer/git-finalizer.test.ts は今回の指定読取範囲外のため内容と現存を確認していない。
- 報告（未検証）: 【R4・要件】spec の requirements/05-local-runner.md:102-125 は、取消し済み Task の旧 process group の停止・消滅確認と stale Result／再開の拒否を要求し、Worktree 自動削除、PR Close、Remote Branch 削除、Revert 等を禁止する。通常の再接続は Checkpoint、Worktree、操作履歴の照合後に新 Execution で再開する。Git 操作の通知消失は実状態を確認するまで確定せず、無条件に再実行しないという Runner の AGENTS.md の境界も必要。
- 報告（未検証）: 【R5・観察】旧入力は src/runtime/cli-adapters/{codex-cli-adapter,claude-code-cli-adapter,local-cli-adapter,conversation-path-boundary,task-workflow-prompt}.ts、src/runtime/{runner-conversation,runner-conversation-production-host,runner-cli-chat,cli-task-coordinator,task-workflow-host,specification-intent-conversation}.ts。src/conversation は現行ツリーに存在せず、会話経路は runtime 以下にある。
- 報告（未検証）: 【R5・Rust 接続点】crates/awop-runner/src/main.rs:259 は task、chat、conversation を失敗終了させる。runtime/execution.rs と process/supervisor.rs は実行・停止の接続点だが、R5 の CLI adapter／会話経路が利用可能である証拠ではない。requirements/05-local-runner.md:151-157 は CLI 切断時の判断待ち停止、正式状態を CLI Session だけに保持しないこと、Worktree 限定と Git 認証の分離を要求する。
- 報告（未検証）: 【R5・検証境界】tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:115-166 は Codex JSONL の最終応答、未導入・未認証、秘密候補・絶対 Path・超過入力の安全停止を扱い、同:283 は inspection 停止時の process group 終了を扱う。tests/unit/runner-cli-chat.test.ts:27,43,71,159 は一度だけの送信、session 変更・不正 context の拒否、不確実な開始の非再送を扱う。tests/unit/awop-09-22-c3-runner-cli-coordinator.test.ts と installed-conversation-cli-supervisor.test.ts は coordinator／host 境界の参照先。
- 報告（未検証）: 【提案・ローカル合成検証】fake Git／transport／CLI と合成 Journal・Checkpoint で、旧版と Rust の成功値・失敗分類、identity／generation 不一致、途中停止、通知紛失後の照合、重複送信、入力制限、判断待ちと stale Result の拒否を比較する。隔離した一時 Git repository では branch・Worktree の実状態と置換・欠落も確認できる。これらは実 Provider、実リモート、macOS の統合挙動の証拠にはならない。
- 報告（未検証）: 【未解決・実環境】macOS Apple Silicon 上の実 process group・VM 境界、インストール済み Codex／Claude Code のバージョン・認証・入出力・停止、実 Git remote／PR の結果不明時の観測、実サービスとの session／restore generation を、移植時に対象と権限を定めて確認する必要がある。実 credential や利用者 repository は合成検証に持ち込まない。
- 報告（未検証）: 【確認した副作用】package.json の test:compile は .test-dist、build は dist を再帰削除する。tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:166,283 は子 process を起動して停止し、一時ディレクトリを再帰削除する。tests/unit/awop-05-11-c2-production-host.test.ts:320,439 はテスト process に SIGTERM イベントを送る。tests/unit/awop-09-21-c7-manual-integration.test.ts:189-204 は process 全体の PATH を一時変更し、fixture を再帰削除する。tests/unit/awop-04-13-runner-workflow.test.ts:286 なども fixture root を再帰削除する。対象外への実削除や第三者 process の停止が発生したという証拠は今回確認していない。

## Follow-up

- なし
