# review-g2-cancel-stop-target-bound-v20 実行Summary

- Task: review-g2-cancel-stop-target-bound-v20
- Worker: slot-2
- Attempt: d2b618b2-cb07-41f6-998f-4e42ff031fbf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:56:08.883Z

## 実行結果

v20 の対象 Rust ファイルをパッチおよび指定された旧ベースのファイルと照合した。通常命令に Repository ID がない場合の以前の指摘は、提示された DB 試験結果と実装上の根拠により解消を確認できた。一方、Restore Generation の値域に受理側と Safety consumer の不一致が残る。パッチ全体の一致とオフライン復旧の実行結果は確認できていない。

## 変更Path

- なし

## 検証

- shasum -a 256 g2-f9c1ecf-regression-batch-v20.patch: SHA-256 は dca23dd17583293a05edb48d04bb26baa29e66a5525a9ae93930c3f17bfdc4c7 で、指定値に一致。
- 指定ベース、パッチの hunk、v20 実ファイルを読み取り専用で照合: cancel.rs、cancel_repository.rs、cancel_repository_test.rs、cancel_safety_outbox.rs、runner_task_command_claim.rs、safety_outbox.rs、db.rs は、指定ベースにパッチを適用した内容と一致。ベースの Git commit 26d9455 自体は独立に確認できていない。
- git apply --no-index --check --reverse g2-f9c1ecf-regression-batch-v20.patch: パッチ全体では browser_repository_ownership_test.rs で不一致となった。対象 Cancel ファイルの個別照合結果とは分けて扱う。
- テストおよび Clippy: 指示に従い再実行していない。Coordinator 提供の現行 v20 専用 DB テスト 1/1 成功と Clippy 成功を使用した。

## Findings

- 報告（未検証）: [残存問題] cancel_repository.rs:344 は Restore Generation の非負だけを検証して Cancel を受理し、同:397–409 で Safety marker を保存する。一方 cancel_safety_outbox.rs:21–30 は 9,007,199,254,740,991 を超える世代を拒否する。prisma/migrations/00000000000001_awop_table_definitions/migration.sql:1262 の制約は非負のみであるため、その値域の現行世代では Cancel が受理されても consumer が STOP を作成できない。受理前に consumer と同じ値域を検証する方法がある。この境界値の実 DB 試験は未実施。
- 報告（未検証）: [確認事実] cancel_repository.rs:319–345 は旧通常命令を参照せず、Execution、Session、Claim、Lease、現行世代と一意な Task Repository から停止先を確定する。複数 Repository は受理前に拒否する。停止済み WAITING は同:172–215 で STOP 不要と判定する。
- 報告（未検証）: [試験証拠] cancel_repository_test.rs:88–105 は Repository ID のない旧通常命令を用意し、同:113–126 で複数 Repository の拒否と状態保持、同:185–207 で Safety worker による STOP outbox 1 件の作成、同:230–246 で停止済み WAITING の命令追加なしの受理を検査する。Coordinator の現行 v20 DB 実行はこのテストの成功を報告している。
- 報告（未検証）: [証拠の限界] STOP outbox 作成は物理プロセスの停止を証明しない。cancel_safety_outbox.rs:150–166 は元 Session がオフラインの場合に marker を残し、safety_outbox.rs:168–180 は現行世代かつ接続中の元 Session を配送対象とする。今回提示された現行 DB テストは、オフライン復旧や世代変更後の物理停止を検証していない。

## Follow-up

- Restore Generation の境界値で受理と Safety consumer の動作を一致させ、専用 DB で確認する。
- オフライン時の marker 保持、再接続時の整理、元 Session と世代の変更後の挙動を、それぞれ実行証拠で確認する。
- パッチ全体の逆適用不一致と、指定旧ベースが commit 26d9455 に対応することを Coordinator 側で確認する。
