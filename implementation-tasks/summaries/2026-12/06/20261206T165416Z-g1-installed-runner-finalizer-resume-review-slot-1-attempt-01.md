# g1-installed-runner-finalizer-resume-review 実行Summary

- Task: g1-installed-runner-finalizer-resume-review
- Worker: slot-1
- Attempt: 3cbda90f-dbd0-436c-bbb0-4d83422be35f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T16:54:16.123Z

## 実行結果

固定コミット6c62899ab9792e64544d2ccd616b10608d777e99を静的に照合した。旧checkpointが残る間は、同じRESUME操作IDと旧Journalを使って受理結果を再取得し、旧Finalizerを実行せずに退避する経路がある。一方、退避完了後にCLIへの応答が失われた場合は、操作IDの自動再利用が確認できず、公開CLIからの安全な再試行は保証できない。Finalizerを伴う公開CLI経路の既存試験と実配布物での動作は未検証。

## 変更Path

- なし

## 検証

- git rev-parse --verify 6c62899ab9792e64544d2ccd616b10608d777e99^{commit}: 指定スナップショットで固定コミットの存在を確認。対象コードはgit showで読み取った。
- 静的照合: 要件、対象ソース、固定版の既存試験を確認。契約に従い試験やGit書き込みは実行していない。

## Findings

- 報告（未検証）: 観測事実 — 公開CLIはtask resumeの前回Executionを、明示引数、旧checkpoint、保存済みclaimの順で選ぶ。checkpointがある場合、Task状態がWAITINGまたはIN_PROGRESSであることと旧Execution、Project、Client、Worktree、Journalを検査する。旧外部操作が未確定なら、停止済みFinalizerの観測証明とWorktreeを再照合する（crates/awop-runner/src/runtime/task_cli.rs:328、crates/awop-runner/src/runtime/recovery_session.rs:37、crates/awop-runner/src/recovery/local.rs:448、同:501）。
- 報告（未検証）: 観測事実 — RESUMEは登録済み利用者、Runner、Binding、現Session、旧Execution、操作IDを含む。送信前に現Sessionとデバイス認可を確認し、応答を要求と照合する。旧checkpointがある受理経路では、ACCEPTEDまたはDUPLICATE、IN_PROGRESS、旧Executionと異なる新Executionを要求し、再度Worktree等を検証してからclaimを保存する（crates/awop-runner/src/transport/cli_task_read.rs:292、同:361、crates/awop-runner/src/recovery/reconnect.rs:195、crates/awop-runner/src/runtime/task_cli.rs:408）。
- 報告（未検証）: 観測事実 — 旧checkpointが残り、同じ現Session・restore generation・Bindingで再試行する場合、checkpointに紐付くresume記録から最初の操作IDを再利用する。別の明示操作IDは拒否され、新しい記録はWAITING時だけ作られる。受理後は旧Journalの正確な行のdigestを名前に使うマーカーへ証明と新Execution／Sessionを保存し、checkpointをchecksum名で退避する。Journal行そのものは変更しない。後のidle判定には、その行に対応するマーカーと一致する退避済みcheckpointが必要となる（crates/awop-runner/src/runtime/recovery_session.rs:317、crates/awop-runner/src/recovery/local.rs:60、同:111、同:532、同:593、crates/awop-runner/src/recovery/reconnect.rs:18）。
- 報告（未検証）: 不具合候補 — crates/awop-runner/src/runtime/task_cli.rs:199、同:328、同:436、同:462。RESUME受理後、claim保存とcheckpoint退避が完了したものの、CLI利用者が最終応答を受け取れない場合、次回はcheckpointがないため保存済みresume操作IDを自動選択しない。--operation-id省略時は新IDを生成し、--previous-execution-id省略時は保存済みの新Executionを前回Executionとして選ぶ。要件04の7.7は再送規則と安全な再開を要求するため、この再試行は元の要求の冪等な再送とは限らない。Control Planeが新しい要求を拒否するか、新Executionをさらに作るかは指定範囲のRunnerコードだけでは確定できず、旧Finalizerの二重実行も確認できていない。
- 報告（未検証）: 既存試験 — crates/awop-runner/src/runtime/task_cli.rs:641のcli_task_claim_composes_receive_resume_replay_and_rejectionは通常claim、RESUME受理、拒否などを確認する。同:864のresume_legacy_fixtureは通常checkpointで不一致DUPLICATEを拒否し、同じ要求の有効なDUPLICATE後に退避する。crates/awop-runner/src/runtime/lease_checkpoint.rs:662のsaved_checkpoint_requires_owned_stop_and_matches_before_retrying_cleanupは同一操作IDの保存・再利用と通常checkpointの復旧を確認する。
- 報告（未検証）: 既存試験 — crates/awop-runner/src/recovery/local.rs:624のinstalled_finalizer_recovery_candidateは旧Journal行、証明、マーカー、退避済みcheckpointの関係と、欠落・行変更時のidle拒否を確認する。crates/awop-runner/src/runtime/lease_checkpoint.rs:577のfinalizer_only_stop_saves_recoverable_checkpoint_without_mutating_journalは停止後checkpointと旧Journalの不変性を確認する。crates/awop-runner/src/transport/cli_task_read.rs:635はRESUME要求と異なる応答の拒否を確認する。これらの存在は実行成功の証拠ではない。
- 報告（未検証）: 未解決 — 指定されたcrates/awop-runner/src/transport/cli_task_receipt.rsは固定コミットに存在しない。指定読み取り範囲内では、確定済み旧Finalizerを伴う公開CLIのACCEPTED／DUPLICATEから退避まで、また受理応答喪失や退避直後の中断を通す既存試験を確認できなかった。マーカーは旧Journal行と新Execution IDを記録するが、その新Executionが実際の受理結果に対応することを後のidle判定単独で再検証するものではない。

## Follow-up

- 許可された別の検証作業として、macOSの公開CLI経路で確定済み旧Finalizerを含むACCEPTED、応答喪失後の同一IDによるDUPLICATE、マーカー作成前後・checkpoint退避後の中断を試験し、旧Finalizerの再実行回数と旧Journal／新Executionを確認する。
- checkpoint退避後に応答を失った場合の再試行について、Control Planeの同一操作ID・異なる操作ID・前回Executionの扱いを、その対象範囲を明示した上で確認する。実配布物と固定コミットの一致も別途確認する。
