# runner-journal-error-boundary-inventory-20261104 実行Summary

- Task: runner-journal-error-boundary-inventory-20261104
- Worker: slot-3
- Attempt: e7159b98-670b-4286-be12-5d571c2b300f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T11:41:13.515Z

## 実行結果

Operation Journal のカスタム Error 識別を安全に撤去するには、producer と guard consumer を同時に移行する必要がある。単一の内部変更としてまとめる候補は特定できたが、公開 caller の互換性と指定範囲外の利用先を確認できないため、破壊なく一括移行できるとは確定できない。ファイル変更、テスト、外部操作は行っていない。

## 変更Path

- なし

## 検証

- 指定範囲の rg、ファイル読取、git diff HEAD: 読み取り専用で実施。テスト、実 filesystem・Git 操作、ネットワーク接続は契約に従い未実施。

## Findings

- 報告（未検証）: 観測: src/journal/operation-journal.ts:138 が唯一の OperationJournalError factory で、直接の throw と src/journal/operation-journal-contract.ts:64 の fail、および src/journal/operation-journal-storage.ts の fail 呼出しが生成元となる。入力不正、状態遷移違反、identity・世代不一致、read/write/storage failure は同じタグで区別される。
- 報告（未検証）: 観測: src/tagged-error.ts:2 の WeakMap は発行された Error の実体を認証する。同じ name や code を持つ偽 Error は Journal error と認識されない。単純な error.code 判定への置換はこの境界を失う。一方 src/journal/operation-journal-storage.ts:38 の ENOENT 判定は別の仕組みで、注入された filesystem の例外について code を構造的に読む。Journal error の真正性とは混同しない。
- 報告（未検証）: 観測: production guard は src/journal/operation-journal-contract.ts:356 の保存データ検証エラー変換、src/finalizer/git-finalizer.ts:553 の identity・世代不一致から OPERATION_ID_MISMATCH への分類、src/execution/runner-task-ingress.ts:451,492 の Journal failure 再送出、src/cancel/remote-cancel-finalizer.ts:562 の Journal conflict と外部結果不明の分岐、src/initial-analysis/runner.ts:901 の RESULT_FINALIZED 特別処理。src/recovery/reconnect-reconcile.ts:424,529 は guard を使わず list の例外を JOURNAL_INVALID として停止し、record の identity と未確定状態を検査する。
- 報告（未検証）: 観測: src/finalizer/git-finalizer.ts:180 の RunnerFinalizerExternalError と src/repository/task-worktree-lifecycle-support.ts:118 の TaskWorktreeLifecycleError も shared tagged-error を利用する別系統である。Journal の移行だけを理由に shared helper を削除できない。
- 報告（未検証）: HEAD 比較: Journal の factory と WeakMap guard は維持される。現在の差分では通知遷移の判定を移し、receive の共通化と EFFECT_REJECTED を追加している。副作用の throw または明示 rejection 後は UNKNOWN の記録を試みる。HEAD の INPUT_INVALID で field がない場合の message は「Operation Journal could not be written.」ではなく「Operation Journal could not be written.」にフォールバックする実装だったが、field 付き入力は従来どおり入力不正として表す。呼出し側では task ingress の catch 範囲と transport error の扱いが変更され、initial-analysis の finalized 時の transport error は通常の Error に変更されている。
- 報告（未検証）: 観測: src/journal/operation-journal.ts:404 は保存済み operationId の payloadDigest・taskId と、incoming および stored context を検査する。未完了なら DUPLICATE、完了済みなら REPLAY を返し、NEW のみ副作用を実行する。binding 用の stored context に限り session rotation を許す。これらは Error の識別方法とは独立した durable identity safeguard として維持すべきである。
- 報告（未検証）: 観測: src/journal/operation-journal.ts:374 は一時ファイルへの排他的書込みと rename を行い、失敗時には一時ファイルの削除を試み WRITE_FAILED を返す。結果保存に失敗した場合、最後の durable intent が残り得るため成功や未実行と断定せず、再受信時の DUPLICATE と recovery の照合を保つ。tests/unit/awop-05-06-crash-recovery-faults.test.ts:134 は模擬 filesystem で結果書込み失敗後の STARTED と副作用非再実行、同:172 は intent 書込み失敗後の再受信を検証している。rename 後に通知だけ失われる実 filesystem の状態はこの証拠だけでは確定できない。
- 報告（未検証）: 観測: requirements/05-local-runner.md:119,143 は再接続時の照合、古い Execution の更新拒否、重複処理の防止を要求する。tests/finalizer/git-finalizer.test.ts:363 は不確定 Commit の UNKNOWN 保存と再実行防止を検証し、tests/unit/awop-05-06-idempotent-receive-replay.test.ts と awop-05-06-intent-result-lifecycle.test.ts は duplicate、replay、UNKNOWN を扱う。これらの既存テストは実行していない。
- 報告（未検証）: 提案: 最小の一括移行候補は src/journal/operation-journal.ts、src/journal/operation-journal-contract.ts、必要なら src/journal/operation-journal-storage.ts、直接 guard を持つ src/finalizer/git-finalizer.ts、src/execution/runner-task-ingress.ts、src/cancel/remote-cancel-finalizer.ts、src/initial-analysis/runner.ts、および上記 Journal・Finalizer・cancel の関連テストである。期待される競合や finalized は明示的な結果として producer が返し、予期しない依存例外は各境界で安全側に扱う設計を検討する。任意の投げられた code を結果として信用しないこと、書込み失敗を正常結果に変換しないことが条件となる。
- 報告（未検証）: 未解決: Journal API は複数メソッドと注入可能な port に公開されている。宣言された範囲外の caller と正式 Ticket・ADR は検査しておらず、戻り値変更の全影響や公開互換条件を確定できない。互換性が必要なら、新しい明示結果 API と caller 移行を段階化し、最後に旧 guard を撤去する必要がある。追加の検証として偽造 Error・getter、persistence failure、duplicate、UNKNOWN、世代不一致を対象とした局所テストと、許可された環境での実 filesystem・Git・integration 検証が必要。

## Follow-up

- 公開 caller の互換性を判断するため、指定範囲外の Journal 利用先と対象の正式 Ticket・ADR の読み取り範囲を明示する。
