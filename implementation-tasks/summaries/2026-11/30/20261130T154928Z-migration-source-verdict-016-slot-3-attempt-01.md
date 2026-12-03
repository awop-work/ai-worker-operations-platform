# migration-source-verdict-016 実行Summary

- Task: migration-source-verdict-016
- Worker: slot-3
- Attempt: b7445161-25a0-41cb-baf7-cf6e16fbb209
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:49:28.430Z

## 実行結果

固定コミットの存在と旧15ファイルの主な責務、および配布Rust側の関連箇所を確認した。ただし、各分岐と通常起動からの呼出経路を十分に照合できていないため、移植の最終判定は保留する。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6; git show / git grep: 両固定版はcommitとして存在。指定範囲のソースを部分的に読み取り、関連Rust実装を検索した。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/command-outbox/command-outbox-repository.ts:135 | 配布:crates/awop-control-plane/src/runner_result_safety.rs:63、runner_task_command_claim.rs:250 | 旧はcommand ID・operation IDの重複とimmutable内容の競合を扱い、unique競合後に再読する。Rustにはoutbox挿入と送信状態更新があるが、全挿入経路の同一性・競合時の副作用およびrestore時の未完了command失効を確認する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/command-outbox/command-replay-identity.ts:38 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs:203 | 旧はoperation、payload、identityの不一致を区別し、保存済みresultのreplayフィールドも比較する。Rustの検索条件には複数のidentityがあるが、全比較項目と不一致時の挙動の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/command-outbox/command-replay-input.ts:218 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs、runner_task_command_claim.rs | 旧は許可フィールド、必須値、数値上限、JSON深度などを検証する。Rustの入口での型・値検証と各境界値を確認する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/command-outbox/command-replay-repository.ts:369 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs:29、runner_task_liveness.rs:23 | 旧のreplayは競合時にtransaction内でAuditを追加し、Audit失敗時に拒否する。Rustにはreplay関連クエリと呼出モジュールがあるが、競合時のAuditと失敗時のtransaction結果、通常起動までの接続を要確認。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-applicability.ts:121 | 配布:crates/awop-control-plane/src/runner_result_safety.rs:146 | 旧はproject、command、operation、payload、execution、session、generationの不一致に加え、無効化やlease期限を判定する。Rust側の条件は一部関連するが、各結果受信経路で全分岐と拒否時の副作用を照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-normalization.ts:89 | 配布:crates/awop-control-plane/src/runner_result_safety.rs、runner_task_stop_results.rs | 旧は保存済みresultとcommandの識別子、数値、日時、statusなどを正規化し、不正な保存値をinvariant違反にする。RustのDB行読取と不正な旧データの扱いを確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-repository-support.ts:229 | 配布:crates/awop-control-plane/src/runner_result_safety.rs、runner_task_workflow_replay.rs | 旧はcommandとresultの整合確認、result作成データ、認可拒否のAudit入力を提供する。Rustの各result受信処理で同じ整合条件とAudit内容が適用されるか確認する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-repository.ts:246 | 配布:crates/awop-control-plane/src/runner_task_stop_results.rs、runner_result_safety.rs | 旧はresult作成をtransactionで行い、認可拒否のAuditやreplay用読取を扱う。Rustの保存、重複・競合、認可拒否時の永続副作用と通常起動の呼出経路を確認する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:71 | 配布:crates/awop-control-plane/src/runner_result_safety.rs:201、runner_task_stop_results.rs:16 | 旧はWAITING中のSTART失敗が特定のinterrupted safe-stopである場合に限り、task versionの1増加を許す。RustにはWAITINGと安全停止に関係する処理があるが、この例外の全条件と適用先の確認が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/confirmation-code-repository-input.ts:228 | 配布:crates/awop-control-plane/src/invite_issue.rs:192、invite_accept.rs:116 | 旧はproject scopeや各操作の入力を解析する。Rustの招待発行・受諾入口で、各入力制約と不正入力時の副作用を照合する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/persistence/confirmation-code-repository-mapping.ts:126 | 配布:crates/awop-control-plane/src/invite_accept.rs:116 | 旧はdigestの定数時間比較と、保存行のメール・期限・status・attempt countなどの整合性を検証する。Rustの比較方法と不正な旧保存行の全分岐を確認する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/persistence/confirmation-code-repository.ts:214 | 配布:crates/awop-control-plane/src/invite_issue.rs:204、invite_accept.rs:137 | 旧は発行、状態遷移、消費・失敗回数更新をtransactionと競合処理で保護する。Rustには発行・期限切れ・検証更新があるが、競合時と失敗時の副作用、および呼出経路を照合する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/persistence/generation-fence.ts:147 | 配布:crates/awop-control-plane/src/backup_generation.rs:196、browser.rs:464 | 旧はgenerationの前進と現在値を検証するfenceを提供する。Rustには現在generationのロックやsessionとの照合があるが、restoreの前進処理と各mutationの同時実行時の保護を確認する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/project-context.ts:102 | 配布:crates/awop-control-plane/src/browser.rs、invite_accept.rs | 旧は登録済みProjectContextを要求し、参照・関連のproject一致を検査する。Rustの各入口とDB mutationでproject scopeが維持されるかを確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/project-list-read-model.ts:226 | 配布:crates/awop-control-plane/src/browser.rs:448 | 旧はsessionの再読、generationと有効期限の照合後にproject一覧を返す。Rustに一覧handlerがありrouteにも接続されているが、失効・期限・membershipおよび不正データの全分岐を照合する必要がある。

## Follow-up

- 各保留項目について、配布版の該当関数から通常起動のrouteまたはworkerまでの呼出元と、旧版の各失敗分岐・永続副作用を固定SHAで追加照合する。
