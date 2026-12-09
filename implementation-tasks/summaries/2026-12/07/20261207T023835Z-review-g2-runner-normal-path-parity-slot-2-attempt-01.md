# review-g2-runner-normal-path-parity 実行Summary

- Task: review-g2-runner-normal-path-parity
- Worker: slot-2
- Attempt: 9f6d24e2-5827-4ddb-9236-60ba2a6a6cd5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T02:38:35.605Z

## 実行結果

固定 checkout の HEAD と tree は指定値に一致した。6項目について通常起動の接続と既存 assert を部分的に対応付けたが、Finalizer 手動・自動、判断待ち通知、Repository 作業準備の旧 assert と Rust assert の対応、および署名済み実機での検証条件は確認しきれていない。したがって移植の同等性は判定できない。一般 Task の実行境界は runtime/commands.rs と execution.rs の Command claim・認可・Worktree・実行経路であり、CLI の Task 受領／再開要求とその記録は別に検証する必要がある。

## 変更Path

- なし

## 検証

- git -C [local path omitted] rev-parse HEAD HEAD^{tree}: HEAD 3cc981e75aff803506abfd934451b4ef71d10b1d、tree 2bc7d33a8b52a976e6a4c185b79892429b26198c に一致。Git は sandbox 内の一時キャッシュ作成について警告したが、識別子を返した。署名済みバイナリとの対応自体は別途確認していない。
- 受領・再開の静的照合: 通常入口: crates/awop-runner/src/runtime.rs:1154 の task_cli::claim。旧 tests/integration/awop-09-22-c2-runner-cli-claim.test.ts:81 は明示的受領／再開、ACCEPTED・DUPLICATE・拒否と claim route を検証。Rust runtime/task_cli.rs:655 は注入 transport で SUBMITTING／ACCEPTED、claim・session の保存、resume の新 Execution、無効 checkpoint 時の送信禁止を検証。これは一般 Task の実行開始を証明しない。実行側は runtime/commands.rs:1108 の注入 fixture が実行一回と Journal 再送を検証する。
- 判断回答の静的照合: 通常入口: runtime.rs:1080 の task_decision_cli::answer。旧 tests/unit/awop-09-22-c5-d3/task-decision-answer.test.ts:194 は送信失敗後の同一 operation 再試行、受理記録と自動続行しないことを検証。Rust runtime/task_decision_cli.rs:489 は注入 HTTP で一回の回答送信、answerOperationId 記録、decisionPending 維持、同一回答の再送抑止と異なる回答の拒否を検証する。
- Finalizer の静的照合: 通常入口: 手動は runtime.rs:1034 の installed_finalizer::manual::execute、自動は runtime.rs:1188 の installed_finalizer::run。旧 tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:106, :208 は注入された lifecycle／transport で command claim、Journal に紐づく Result、拒否後の同一 Result 再送を検証。Rust runtime/installed_finalizer.rs:591 は session・execution による Journal 選択と再取得を検証するが、手動と自動の通常入口から副作用・送信までを対応付ける assert は今回確認しきれていない。
- 判断待ち通知の静的照合: 通常入口: runtime.rs:1279 の task_waiting_delivery::publish。Rust runtime/task_waiting_delivery.rs:284 は注入送信で同一 event の再送、現在の ACK のみ記録、operation identity と古い候補の拒否を検証。旧側の対応する通知生成から送信までの assert は未特定。判断回答の検証だけでは通知到達を証明しない。
- CHECKPOINT の静的照合: 通常入口: runtime/commands.rs:567 の checkpoint dispatch。旧 tests/integration/awop-04-13-normal-checkpoint.test.ts:65 は process boundary fixture で停止、保存、同一 Result 再送および receipt を検証。Rust runtime/commands.rs:1685 は注入 claim の digest・scope を検証し、runtime/lease_checkpoint.rs:695 は実 Git fixture と注入送信で保存、receipt、送信失敗後の同一再送、Worktree 再利用を検証する。両者ともこれらの assert だけでは署名済みアプリの通常起動を通じた実機検証とはいえない。
- Repository 作業準備の静的照合: runtime/commands.rs:739 と runtime/worktree_host.rs の Worktree 準備、および runtime/app.rs:174 の Repository setup を確認。旧 tests/integration/runner-repository-setup.test.ts はローカル Repository の identity、branch、作業ツリー非変更を検証。Rust runtime/worktree_host.rs:485, :559 は偽 Authority／Git で承認済み Worktree、古い lease の拒否、不確実な作成後の Git 呼び出し回数を検証する。旧 setup と Rust setup 自体の通常入口からの対応は未確認。
- .github/workflows/ci.yml の静的確認: CI は macOS ARM64 で cargo test --locked --workspace、TypeScript の unit・integration suite、unsigned Rust distribution の build・verify を定義する。unsigned distribution の CLI 検査は help と不正 status 入力等であり、6項目の署名済み実機通常経路を示すものではない。今回 CI やテストは実行していない。

## Findings

- 報告（未検証）: 確認済みの Rust assert は主に注入 transport・Authority・Git や局所 fixture を用いる。6項目を署名済み Runner の通常起動から通した実機検証の根拠は今回得られていない。

## Follow-up

- 同じ固定 checkout の範囲で、Finalizer 手動・自動、判断待ち通知、Repository setup の旧・Rust assert と通常起動条件を引き続き対応付ける。
- 署名済み Runner の成果物と指定 tree の対応、および6項目の実機検証記録を、許可された資料があれば確認する。
