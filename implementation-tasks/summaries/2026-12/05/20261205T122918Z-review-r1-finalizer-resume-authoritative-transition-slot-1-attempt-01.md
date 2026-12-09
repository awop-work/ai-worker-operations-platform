# review-r1-finalizer-resume-authoritative-transition 実行Summary

- Task: review-r1-finalizer-resume-authoritative-transition
- Worker: slot-1
- Attempt: a1648240-13de-4361-91aa-ca04eb581a99
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:29:18.916Z

## 実行結果

指定範囲では、RESUME が新しい Execution を作り、旧 Finalizer 行を終端化しないことを確認した。通常の claim と未保存結果の delivery も、新 Session から旧 Execution の行を処分できない。ただし、認証済み RESUME の入口とバックグラウンド recovery の実装が読取範囲外にあるため、既存の別の authoritative transition が旧行を処分できるかは結論できない。

## 変更Path

- なし

## 検証

- 指定された source、要件、比較記録の読取と対象ファイルの git status: 実施。DB 接続、テスト実行、旧版との比較再実行は行っていない。

## Findings

- 報告（未検証）: 観察: 現在の作業ツリーでは crates/awop-control-plane/src/runner_finalizer_queue.rs、runner_result_safety.rs、runner_task_checkpoint_store.rs に未コミット変更がある。以下は HEAD ではなく、その変更を含む現在の source の観察である。
- 報告（未検証）: 観察: crates/awop-control-plane/src/runner_session.rs:363 の store_connection は認証と現行 Restore Generation を確認し、旧 CONNECTED Session を CLOSED にして新 Session を挿入する。同 transaction には Execution や Finalizer 行の変更はない。
- 報告（未検証）: 観察: crates/awop-control-plane/src/runner_task_resume.rs:8 の WAITING 条件は最新の旧 Execution、Task・Claim・契約・権限などを確認する。resume は同ファイル:100-143 で旧 Session の閉鎖、旧 Lease の解放、競合解除、空き枠を確認し、:177-231 で新 Lease、新 attempt の STARTING Execution、Task の IN_PROGRESS 遷移と履歴、新 Execution に紐づく START outbox を同じ渡された transaction に書く。旧 Execution を新 Session に付け替えず、旧 Execution、Verification Snapshot、Finalizer 行も更新しない。呼出元での認証と commit は範囲外のため未確認。
- 報告（未検証）: 観察: crates/awop-control-plane/src/verification_fence.rs:3-46 は Snapshot が ACTIVE でも、それに紐づく Execution が最新かつ STARTING または RUNNING であることなどを要求する。新 Execution の作成後、旧 Snapshot は行自体を supersede しなくてもこの fence を通れない。新 Execution に対する自動 Finalizer は runner_finalizer_automatic.rs:224-304,365-388 で現在の Session・Execution と accepted verification を照合する。
- 報告（未検証）: 観察: 旧 command に未保存結果がある reconnect 経路では、runner_finalizer_queue.rs:291-330 の claim は旧行に結び付いた Execution の Session と接続 Session の一致を要求するため、新 Session は旧行を取得しない。delivery は同ファイル:393-436 で Runner・Session・Generation と現在 Execution を確認し、未保存結果の受入時だけ :438-455 で SAFE_STOPPED または DELIVERED を保存する。保存済み結果の重複確認も Session 照合の後にある。
- 報告（未検証）: 観察: runner_finalizer_queue.rs:479-507 の delivery 後 continuation 呼出しは受理済みまたは重複の SUCCEEDED に限られる。その関数本体と定期 recovery は runner_task_liveness.rs:23-28 が範囲外の runner_task_workflow_replay.rs から公開しているため、未保存の旧行を別途終端化するかは確認できない。runner_task_checkpoint_store.rs:9-62 の checkpoint 条件は旧 Execution と command_outbox／operation_results に関するもので、確認した record 経路自体は Finalizer queue の disposition を示さない。
- 報告（未検証）: 観察: 比較記録 implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261205T121837Z-coordinator-finalizer-reclaim-comparison.md は、同じ合成条件で旧版が新 Session から再取得して SAFE_STOPPED を保存し、Rust は空を返して旧行を保持したと報告する。この結果は再検証していない。
- 報告（未検証）: 提案（暫定）: 追加調査で既存 recovery に処分経路がないと判明した場合は、認証済み recovery／RESUME の transaction 境界で旧 command の未確認状態を永続的に安全停止として扱う最小変更を検討する。Runner の成功結果を捏造せず、旧 Execution の Session を付け替えず、Git を再実行しない設計とする。具体的な保存表現は既存 schema と recovery の確認後に決める。
- 報告（未検証）: 受入ケース（暫定）: 未保存結果の旧行の冪等な安全な処分、実際に保存済みの結果の保護、旧 Session・失効権限・異なる Runner／Generation の拒否、同時 delivery／recovery と rollback の競合、旧 Snapshot の fence、新 Execution の正当に検証済み作業が通常通り進むことを確認する。要件 requirements/05-local-runner.md:119-125,141-143 と requirements/04-workflow.md:176-192 は、新 Execution での再開、切断前更新の拒否、実状態の再照合と段階順序を要求する。

## Follow-up

- 読取範囲を拡張し、RESUME の認証入口・呼出元 transaction、crates/awop-control-plane/src/runner_task_workflow_replay.rs とその recovery 実装、実際の operator／task recovery および Finalizer 保存 schema・関連実装を確認する必要がある。指定された runner_finalizer.rs、runner_finalizer_start.rs、browser_finalizer.rs は現在の指定位置に存在しなかったため、実際の対応ファイルの特定も必要。
