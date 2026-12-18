# R2-W06 再レビュー後のGit操作と再開の確認

- Worker: `coordinator`
- Attempt: 手動記録／R2-W06-review 02
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-18T12:44:32Z

## 実行結果

[前回の結合確認](./20261218T091701Z-R2-W06-review-coordinator-attempt-01.md)では、サーバーの照会応答をRunnerの試験用記録と照合した。通常の評価結果とは成功値が異なり、実際には評価に成功してもGit操作が始まらなかった。また、作業を停止して新たな実行で再開すると、提出先の記録が欠けていた。両方を修正した。

## 変更Path

| 対象 | 確認した版 | 修正箇所 |
| --- | --- | --- |
| [Runner #86](https://github.com/awop-work/awop-runner/pull/86) | `97723bff9fd4` | `crates/awop-runner/src/runtime/installed_finalizer/ownership.rs` と工程・受領・結果送信の処理。[実装と試験](../../tickets/17-phase-2/AWOP-17-14-C19/20261218T100142Z-slot-2-attempt-01.md) |
| [サーバー #206](https://github.com/awop-work/awop-control-plane/pull/206) | `1e8252c5f5e9` | `crates/awop-control-plane/src/runner_task_resume.rs`、`task_submission/resume.rs` と `resume.sql`、受領処理と再開試験。[実装と試験](../../tickets/17-phase-2/AWOP-17-14-C20/20261218T095458Z-slot-1-attempt-01.md) |
| [資料 #294](https://github.com/awop-work/ai-worker-operations-platform/pull/294) | `2f5f4b22de52` への追記 | `implementation-tasks/` の実行順、集計、要件との対応、Git操作のチケットと確認記録 |

## 検証

- 両リポジトリで `cargo fmt --all -- --check`、対象パッケージの `cargo check --offline --locked --all-targets` と `git diff --check` が成功した。Runnerは `cargo test --offline --locked -p awop-runner --lib finalizer` の34件、修正工程4件、通常工程と再開の各1件が成功した。サーバーはHTTP契約10件、通常実行のFinalizer 10件が成功した。
- 隔離したソースのコピーに試験用の受け渡し処理を加え、`cargo test --offline --locked -p awop-control-plane --lib` の対象を選んで `--ignored --test-threads=1` で実行した。専用PostgreSQL 16を使い、新規受領とWebで提出先を確認した旧受領の各々で、自動開始と手動開始を試した。
- 4通りとも、サーバーが発行した実装・検証・評価の命令をRunnerに渡した。Runnerが記録した結果と送信内容を照らし合わせ、その送信結果をサーバーの受理処理に渡した。返った検証・評価のIDを同じ記録と照合し、実際のローカルGitでコミットと隔離先へのプッシュを行い、模擬GitHubでドラフトPRを作成した。サーバーが各操作の結果を受理し、受理後は同じ命令を照会できないことも確認した。
- サーバーの再開は別の専用DB試験で確認した。受領・再開・拒否など10件、移行と既存の回帰試験10件、新規受領から再開する追加試験1件が成功した。新規・確認済み旧受領とも、停止と再接続の後に新実行で検証・評価をやり直し、コミット命令の取得と照会まで進んだ。再送、同時再開、途中失敗、本人の不一致や未確認の旧受領に対する拒否も確認した。

- 資料13ファイルの参照1,471件、全201件の状態、依存順、見積もりを確認した。完了143件、残り58件、見積もりは638人日。awop-ops の `npm run check:traceability`、`npm run check:decision-mapping`、`npm run check:open-decisions` はいずれも失敗した。検査対象のパスを揃えて出力を比較し、基準版 `10725ed8b923` と指摘が一致した。

## Findings

- Runnerは通常の検証で `PASSED`、評価で `PASS` を要求する。工程ごとに受領の根拠、対象、作業ツリー、実行、接続、世代と結果を照合する。評価だけの差し替え、古い基準コミット、失効した権限を拒否した。[C2](../../../17-phase-2/tickets/AWOP-17-14-C2.md) と [C14](../../../17-phase-2/tickets/AWOP-17-14-C14.md) の完了は、この再試験を根拠とする。
- サーバーは同じ担当者・Runner・対象・提出先と選択版を照合し、新実行の受領と開始命令を同一トランザクションで保存する。前の接続、Lease、検証結果やGit操作の許可は継承しない。[C9](../../../17-phase-2/tickets/AWOP-17-14-C9.md) と [C16](../../../17-phase-2/tickets/AWOP-17-14-C16.md) の完了も確認した。

## Follow-up

リポジトリ間の受け渡しには試験用の処理を使い、AIと対象コードの試験結果、GitHubを模擬した。実際のアカウント、顧客のリポジトリや既存DBは使用していない。提出先変更後の再検証は [C7](../../../17-phase-2/tickets/AWOP-17-14-C7.md)、StagingでのPR作成直後の通信断は [AWOP-17-24](../../../17-phase-2/tickets/AWOP-17-24.md) で扱う。
