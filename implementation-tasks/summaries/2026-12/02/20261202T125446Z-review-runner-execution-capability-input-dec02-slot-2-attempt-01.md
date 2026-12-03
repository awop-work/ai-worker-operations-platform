# review-runner-execution-capability-input-dec02 実行Summary

- Task: review-runner-execution-capability-input-dec02
- Worker: slot-2
- Attempt: e74fd394-f642-4424-ac37-bd686b190fc6
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T12:54:46.886Z

## 実行結果

Runnerの固定版84ab9b8とf25d5bcを読み取り専用で照合した。入力と主な能力の条件・代表的な差を確認したが、旧2ファイルの全exportについてRust側の対応と通常起動経路を完全には追跡できていない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree: 指定された固定Commitのソースを静的に確認。テストや実装は実行していない。Gitは一時キャッシュを作成できない警告を出したが、参照したオブジェクトの読み取りは成功した。

## Findings

- 報告（未検証）: 入力の共通部分: 旧task-execution-input.ts:117-147,151-190とRust execution/ingress.rs:242-264は、空またはNUL入りcommand、文字列以外またはNUL入りargsを拒否し、args省略時は空配列にする。REPOSITORY_COMMANDへのproviderPermissionEnvelopeも拒否する。旧はkindの小文字別名も受理するが、Rustのwire入力は大文字2種のみ。
- 報告（未検証）: 旧入力: taskId、kind、command、executionScope、worktreeが必須。args、providerPermissionEnvelope、workerEventSinkは任意で、存在するundefinedや未許可フィールドは拒否する。executionScopeはprojectId、repositoryId、taskIdが必須、executionIdとrecordは任意で、反復IDの一致を検査する。旧task-execution-input.ts:39-48,62-115,150-190、task-execution-scope-input.ts:90-118,124-203。
- 報告（未検証）: 入力境界の差: Rust ingress.rs:38-80,225-245では認証済みenvelopeと別途渡されるrecordからIDを取得・照合し、executionIdを必須とする。旧のworktreeやworkerEventSinkを同じJSON入力として受ける形ではない。Rust runtime/execution.rs:315-365では別引数のisolationが欠落または不一致ならworktree-boundary-unavailableとなる。
- 報告（未検証）: 旧能力の取得: normalizeTaskExecutionGateOptionsは9参照を保持し、非recordなら全てundefined。availabilityはtrueのみREADY、その他の返値はPAUSED、欠落・例外はUNAVAILABLE。queueはstartHeavyExecution関数、stopは凍結済みrecordのobserveDescendants関数が必要。resourceは検証成功かつENABLEDでREADY、無効ならDISABLED、例外はUNAVAILABLE。旧task-execution-gate-capabilities.ts:22-37,53-134。
- 報告（未検証）: 旧owner policyはresolve関数から取得し、sourceEnvironment、allowedEnvironmentKeys配列、egressPolicyのみを持つplain recordを要求する。欠落・余分なキー等は拒否する。準備段階では各能力の欠落や無効に応じて開始前にDISABLEDを返す。旧task-execution-gate-capabilities.ts:136-205、task-execution-gate-preparation.ts:144-213。
- 報告（未検証）: Provider Permissionの再export: 旧prepareProviderPermissionは非AIまたはenvelope省略時に空結果を返すが、実際のAI準備ではenvelope、gate、revocation monitor、state portが揃わなければ認可拒否となる。envelopeにはprojectId、runnerOwnerUserId、providerId、adapterId、accountId、snapshotが必須、decisionは任意。currentReadRequestはIDとpolicyVersion等を投影し、snapshotsMatchはID・権限ID・versionを比較する。旧task-execution-provider-permission-input.ts:138-173,175-193,225-282,285-317、task-execution-provider-permission-revocation.ts:65-117、task-execution-gate-preparation.ts:131-141,163-175。
- 報告（未検証）: 単独Rust側で確認できた範囲: ingressの入力検証とService::executeの認可・worktree再検証は存在する。VM境界は明示的なtest-only構成で、macOS、resource、worktree identity、空環境、REPOSITORY_COMMAND、repository向けdeny設定と固定fixture command等を要求する。旧の一般的なAI実行や任意commandの正常系と同一とは扱えない。Rust execution/ingress.rs:421-450、runtime/execution.rs:333-384、security/vm_boundary.rs:190-206,220-297。
- 報告（未検証）: 型exportのTaskExecutionSlotsQueue、TaskExecutionGateOptions、TaskExecutionResourceGateRead、ParsedTaskInput、ParsedProviderPermissionEnvelope、PreparedProviderPermissionは実行時関数ではなく、上記の能力・入力・permissionの形を表す。parseTaskIdentityは旧task-execution-scope-input.ts:71-77で安全なTask IDを検査する。Rust ingress.rs:38-80は認証済みIDとrecordの一致を検査するが、ID形式の完全な同値性は未確認。

## Follow-up

- 通常起動の到達範囲と単独Rust実行ゲートの呼び出し元をさらに追い、各能力の取得元・欠落時、Provider Permissionの各再exportに対応する処理の有無を確定する必要がある。既知の通常起動で新しいタスクを受領しない差の再証明は行っていない。
- Rust側のID形式検査と旧parseTaskIdentityの完全な同値性、ならびに通常起動でのworkerEventSink相当の取得・欠落時の挙動は未確認。
