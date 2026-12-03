# port-old-local-git-reconcile 実行Summary

- Task: port-old-local-git-reconcile
- Worker: slot-3
- Attempt: 6cc8b741-0a9b-40f2-867e-3743c7097cc9
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T01:48:01.464Z

## 実行結果

旧Git操作の突合せ・通知復旧は試験で注入された機能として確認できた。Rust通常機能には未確認状態での待機とWorktree観測があるが、旧試験のPUSH結果を観測して通知する一連の配線は確認できない。既存チェックアウトの更新は対象外とした。

## 変更Path

- なし

## 検証

- 対象ファイルの比較版84ab9b8とf25d5bc、およびf25d5bcと作業ツリーの差分確認: 照合した旧実装・旧試験・Rustの主要ファイルに差分なし。Gitは一時キャッシュ作成の警告を出したが、比較コマンドは終了コード0で完了した。
- 旧試験、Rustソース、既存parity観測の読み取り: 実行環境での再現や試験実行は依頼範囲外のため行っていない。

## Findings

- 報告（未検証）: 観測事実：対象supportの公開関数はisPlainRecord、hasOwn、readOwn、hasOnly、parseSessionId、parseJsonField、isTerminalStatus、parseRequest、parseObservation、savedResult、isObserver、isJournal、isReporter、isTransportPort、notificationStatusFor。旧通常ソースではreconcile・reportの入力検査、依存判定、結果取出しに使われ、旧試験からの直接参照はない。公開定数は観測状態、結果状態、report operation keyの3件。根拠：src/repository/git-operation-reconcile-support.ts:33,159、src/repository/git-operation-reconcile.ts:51、src/repository/git-operation-report.ts:242、specのdocs/migrations/rust/2026-11-30-parity/source-symbol-uses.tsv:4611。
- 報告（未検証）: 観測事実：旧公開入口createGitOperationReconcilerとcreateGitOperationTransportReporterは単体試験から直接構築される。再接続側はreconcilerを受け取るが、通常配布での構築・注入は既存調査でも確認されていない。結合試験はPUSHの保存済み結果、MATCHED観測器、transportを明示注入して新sessionで通知し、元のoperationId・digest・executionIdを保持する。根拠：tests/integration/awop-09-02-git-notification-reconcile.test.ts:115,147,165,209、specのdocs/migrations/rust/2026-11-30-parity/standalone-capabilities.md:15。
- 報告（未検証）: 部分移植：不明・不一致時に再開を止める安全側の判定と、WorktreeのHEAD・branch・状態・digest観測はRustにある。旧PUSH試験のMISMATCHEDと副作用非再実行の期待はtests/unit/awop-09-02-git-notification-reconcile.test.ts:163。Rustはcrates/awop-runner/src/recovery/reconnect.rs:212,222,231で状態とJournalを検査し、外部操作が未確認なら待機する。実際のWorktree観測はcrates/awop-runner/src/recovery/local.rs:200、repository/git.rs:407。これは旧の個別操作observerと同一の判定を意味しない。
- 報告（未検証）: 差・未確認：保存済みPUSH結果のMATCHED観測後の通知、STARTEDからの結果保存、送信成功後の通知済み記録、送信失敗後の再起動再送について、Rust通常起動の対応する一連の配線は確認できない。旧試験はtests/unit/awop-09-02-git-notification-reconcile.test.ts:108,189,228,294、旧処理はsrc/repository/git-operation-reconcile.ts:109,159,228。Rustのcrates/awop-runner/src/recovery/reconnect.rs:18は未通知のGIT_EXTERNALをidleとせず待機する。既存観測も同じ観測・送信配線を未発見としており、通常製品間の回帰とは断定できない。
- 報告（未検証）: 未確認：旧reportの現sessionによるEnvelope生成、入力エラーの安全化、transportエラー伝播の同一入力での対応。旧試験はtests/unit/awop-09-02-git-notification-reconcile.test.ts:265,344、旧実装はsrc/repository/git-operation-report.ts:185。Rustのcrates/awop-runner/src/transport/finalizer.rs:35には現sessionを検証するFinalizer配送があるが、別の契約であり同等とは判定できない。
- 報告（未検証）: 既存観測の範囲：specのdocs/migrations/rust/2026-11-30-parity/runner-recovery-and-worker-events.md:12は22条件のローカルJournal判定を記録するが、旧Git操作通知の送信までを実証するものではない。旧試験入力として確認した操作はPUSHで、他のGit操作について同じ結果を推定しない。

## Follow-up

- なし
