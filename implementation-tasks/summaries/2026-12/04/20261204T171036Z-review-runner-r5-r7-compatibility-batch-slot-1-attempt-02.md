# review-runner-r5-r7-compatibility-batch 実行Summary

- Task: review-runner-r5-r7-compatibility-batch
- Worker: slot-1
- Attempt: 1a102d85-15c3-422a-ada7-2db93d4dd325
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-04T17:10:36.962Z

## 実行結果

固定旧版 84ab9b8 と現在の Rust 作業ツリーを読み取り専用で比較した。R7 では、保存済み結果の再送は実装されている一方、中断した未完了操作は実運用の再起動経路から RESULT_UNCERTAIN を永続化・送信できない。R5 では、Claude の通常の成功結果は現在の未コミット変更で扱われるが、一部の結果イベントの判定と preflight の期限に旧版との差がある。

## 変更Path

- なし

## 検証

- git status --short および git diff --stat 84ab9b8 -- 指定された Runner 読取範囲: 読み取り専用で実行。現在の HEAD は 1699715。指定範囲に既存の未コミット変更と未追跡ファイルがある。
- テスト実行: 契約で禁止されているため未実行。以下のテスト結果はソース上の確認であり、実行成功を意味しない。

## Findings

- 報告（未検証）: 【R7・要対応】中断後の STARTED Journal は新たな解析を実行せず、Rust の crates/awop-runner/src/state/journal.rs:475-492 で Duplicate となる。crates/awop-runner/src/analysis/transport.rs:111-120 は、所有プロセスの停止を確認できた場合だけ SAFE_STOPPED／RESULT_UNCERTAIN を保存し、それ以外は Error::Uncertain を返す。実運用の Mailbox は crates/awop-runner/src/runtime/initial_analysis_mailbox.rs:72-84 で停止確認を実装せず、handler.rs:32-34 の既定値 false を使うため、再起動後にこの結果は書かれず送られない。runtime/initial_analysis.rs:229-274, 298-300 はそのエラーでレーンを停止する。旧版 84ab9b8 の src/journal/operation-journal.ts:378-390 と src/initial-analysis/runner.ts:869-895, 925-933 は、未完了 Duplicate に対して uncertain を記録し結果を送る。停止未確認のまま再実行や完了扱いをしない境界を維持しつつ、独立した停止確認を実運用経路へ接続し、確認後に永続化・送信することを提案する。停止確認が実際に可能かは未検証。
- 報告（未検証）: 【R7・既存の再送経路】信頼できる終端保存結果は新しい結果ではない。Rust の journal.rs:475-490 は digest、task と binding context を照合して Replay を返し、analysis/transport.rs:121-158 は保存結果と Result ID を検証し、Draft があれば先に再送し、結果の受領後に通知済みを記録する。通知済みの RECEIVED は DUPLICATE に変換する。旧版も src/initial-analysis/runner.ts:898-933 で同様に保存結果を再送する。requirements/05-local-runner.md:141-143 は最新権限の確認と重複処理の防止を要求する。
- 報告（未検証）: 【R7・テスト不足】crates/awop-runner/src/analysis/transport.rs:290-346 の replay_and_identity_boundaries は結果保存後の送信失敗と再送を確認するが、STARTED の中断を作らない。runtime/initial_analysis.rs:419-426 の既存レーンテストも、停止未確認と保存済み Draft の再送を扱うが、再起動後の uncertain 永続化・送信は示さない。実際の不足を検証するには、停止確認済み／未確認の STARTED を準備し、再実行なし、Journal の結果、送信と通知状態を確認する局所テストが必要。追加後の最小候補は cargo test --manifest-path crates/awop-runner/Cargo.toml <追加するテスト名>。コマンドは未実行で、環境での成立も未確認。
- 報告（未検証）: 【R5・通常成功は現作業ツリーで対応、判定差あり】旧版 84ab9b8 の src/runtime/cli-adapters/local-cli-adapter.ts:291-311, 746-760 は終了成功後の JSON の result を REQUEST_MESSAGE／REQUEST_ANSWER の本文として扱う。現在の crates/awop-runner/src/cli_adapters/claude.rs:3-7, 25-27 と mod.rs:504-516 も単一 JSON を読む。未コミット変更を含む mod.rs:229-238, 249-298 は subtype=success の result を変換し、mod.rs:913-958 の既存テストが成功・エラー・秘密値の例をカバーする。ただし旧版は result の subtype や is_error をここで検査しないため、例えば subtype がない result は旧版で本文候補になり、現在は InvalidOutput になる。これを仕様上の意図的な厳格化とするか互換性修正とするかは、提示要件から確定できない。結果イベントのみを受け入れるという別のストリーミング経路は確認できず、双方の通常起動は --output-format json である。
- 報告（未検証）: 【R5・preflight の挙動差】旧版 84ab9b8 の src/runtime/cli-adapters/local-cli-adapter.ts:615-620 は会話実行時に availability を呼ぶが、その呼び出しには独立した 5 秒タイマーがない。同ファイル:895-910 の 5 秒タイマーは明示的な availability 検査用。現在の Rust は crates/awop-runner/src/cli_adapters/mod.rs:429-450 から availability.rs:58-80 の共通 5 秒期限を使用するため、遅い正常 probe でも会話を開始せず ProcessFailed になり得る。停止を確認できない場合は ReleaseBlocker を返す。期限は安全な停止境界にも関わるため、単純な削除は推奨しない。旧版との結果・再試行差を受け入れるかは未確定。
- 報告（未検証）: 【R5・テスト範囲】既存の mod.rs:913-958 のポータブルな検証ゲートテストは Claude 結果をカバーするが、probe や期限を通らない。availability.rs:128-179 の既存テストは固定 probe と失敗分類を確認するが、実際の 5 秒期限を検証しない。両条件を一つの既存テストだけでカバーできる証拠はない。実プロセスと期限を含むポータブルな既存テストの有無は、許可された読取範囲内で確認できなかった。
- 報告（未検証）: 【既存差分】指定範囲では cli_adapters/mod.rs、runtime/initial_analysis.rs、runtime/initial_analysis_mailbox.rs を含む多数の変更と未追跡ファイルが作業前から存在した。Claude の通常成功を扱う変更とそのテストは未コミット差分であり、HEAD 1699715 のみの挙動として扱えない。ファイルは変更していない。

## Follow-up

- なし
