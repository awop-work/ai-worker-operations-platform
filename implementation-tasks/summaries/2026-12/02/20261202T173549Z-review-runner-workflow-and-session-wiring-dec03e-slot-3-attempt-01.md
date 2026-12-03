# review-runner-workflow-and-session-wiring-dec03e 実行Summary

- Task: review-runner-workflow-and-session-wiring-dec03e
- Worker: slot-3
- Attempt: 7ecb36b2-30e8-4a5d-9102-2388e72f0a56
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T17:35:49.007Z

## 実行結果

固定版の呼出経路と既存実測を照合した。Workflow結果には合成入力で確定した差があり、接続候補の失敗処理には具体的な未確定入力が残る。レビューの完了と製品挙動の未確定は別に扱う。

## 変更Path

- なし

## 検証

- 固定版 84ab9b8・f25d5bc の指定ソースと既存 parity 資料の読み取り: 完了。既存の命令・結果・Journal比較は再実行していない。

## Findings

- 報告（未検証）: 【差を確定：通常起動】旧 84ab9b8 の src/runtime/main.ts は RunnerTaskIngress を作成して接続し、命令受領を接続する。既存資料 docs/migrations/rust/2026-11-30-parity/findings.md:15 によると、Rust f25d5bc の通常起動は実行ホストを渡さず、タスク受領を HTTP 送信前に止め、通常の命令取得・結果返送ループも動かない。命令生成の一致を実行完走の証拠にはできない。
- 報告（未検証）: 【差を確定：Workflow結果】旧 src/runtime/task-workflow-results.ts の parseWorkflowResult、bindHostWorkflowResultIdentity などと Rust execution/ingress.rs の receive・workflow/result.rs の終端判定について、runner-workflow-command-handover.md の既存200条件では保存直前165条件が一致し35条件が異なる。うち停止確認待ちを伴う開始済み完了・失敗10条件では Rust が Workflow 証跡を除き、完了を失敗へ変更する。合成プロセス結果であり、通常実行での発生や配送は未実証。
- 報告（未検証）: 【同じ責務を実測済み：Workflow識別と保存】runner-workflow-command-handover.md と runner-workflow-replayed-identity.tsv は、保存結果の命令識別照合150条件で両版一致を記録する。runner-workflow-saved-replay.tsv では各版の保存結果を相互に読み、通知前後の状態を50条件で確認している。ただし同じ入力から保存される内容自体は50条件中25条件で異なる。結果の再読ができることと保存内容の一致は別の判定。
- 報告（未検証）: 【同じ責務を実測済み：受付・通知元の一部】runner-workflow-issued-source.tsv と runner-workflow-command-handover.md は旧受付・結果・担当・セッションの75条件を記録し、旧 runner-task-ingress.ts:290–296,715–716 と Rust execution/ingress.rs:495–513、transport/task_result.rs:224–246 の保存入力・通知証跡の照合を示す。実測範囲は Journal 書込み直前までで、通常起動の結果配送と再接続後の永続状態は未確定。
- 報告（未検証）: 【具体的な未確定入力あり：命令受付】旧 src/execution/runner-task-ingress-parsing.ts の parseAcceptedCommand は通常受付の解析を担い、Rust execution/ingress.rs の identity・task・receive が対応する検査を持つ。固定版テスト `accepted command rejects workflow ${field} mismatch before dispatch` の検査箇所 tests/unit/awop-04-13-runner-workflow.test.ts:164 と `workflow command with matching current envelope reaches the dispatcher` の同:177–178 について、同じ各 field の不一致・一致入力を Rust の実際の受付境界へ渡し、拒否と dispatch の有無を観測する入力が残る。case-oracles.tsv:3220,3241 は名前の類似だけでは意味の同一性を確定していない。
- 報告（未検証）: 【具体的な未確定入力あり：接続候補】旧 src/transport/transport-session-guards.ts の closeCandidateChannel は不正候補から閉じられる channel を取り出して best effort で閉じる。Rust transport/session.rs の connect は不正応答・欠けた principal/channel・未対応 schema の候補を閉じる分岐を持つ。一方、通常の transport/production.rs の connect_session は応答を検査してから SessionChannel を生成し、失敗を Connector で単位エラーへ変換する。両版の製品経路で同じ候補クローズ副作用が発生するとまでは実測できない。
- 報告（未検証）: 【残入力の観測箇所】固定版テスト `closes a candidate channel when the handshake response is malformed` の tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:201,205,206、および `rejects an unsupported negotiated schema and closes the candidate channel` の同:189,193,194 について、同じ不正応答・未対応 schema を与え、返却エラー、候補 channel の close 回数、既存セッションの状態を Rust の Session::connect と製品 Connector でそれぞれ観測する必要がある。case-oracles.tsv:3376,3381 は共有入出力・副作用の個別突合を未完了と記録する。

## Follow-up

- 未確定の受付・接続候補について、記載した固定版テスト入力と観測箇所に対応する比較結果を別途取得する。通常起動の Workflow 配送・再接続後の状態は、その経路が実行可能な条件で別途検証する。
