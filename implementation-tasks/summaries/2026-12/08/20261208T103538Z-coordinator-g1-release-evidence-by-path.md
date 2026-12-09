# G1の移植項目と配布版の確認状況

- Worker: `coordinator`
- Attempt: 旧集計9件と現行の配布条件の照合
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-08T10:35:38Z

## 実行結果

移行計画10.3節の旧集計9件と、その後に追加された取下げ詳細を照合した。最後のStaging切替記録ではControl Planeが `4bf524c`、実機記録は公証済みRunner 0.2.7。後続のControl Plane `f9c1ecf` はマージ済みで、自動配布の `validate` が待機中だった。 [Staging切替](../../tickets/04-workflow/AWOP-04-13-C1/20261208T074950Z-coordinator-staging-workflow-scope-cutover.md) · [Runner実機](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md) · [後続配布](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48023019949)

| 対象 | 成立済みの証拠と残る確認 |
| --- | --- |
| タスク受領・再開 | 通常CLIの明示要求と保存はローカル、配布元CIでは同時受領と復旧を確認済み。署名済みRunnerとStagingを組み合わせた既存試験専用経路の通し証拠が残る。 [CLI](../../tickets/09-interface-and-artifacts/AWOP-09-22-C2/20261205T060311Z-coordinator-retained-execution-cli-acceptance.md) |
| 判断待ちへの回答 | CLI・監視画面の選択送信とControl Planeの結果は局所試験で確認済み。Stagingでの反映は未確認。 [回答](../../tickets/09-interface-and-artifacts/AWOP-09-22-C5-D3/20261203T140444Z-slot-1-attempt-01.md) |
| Finalizer開始・自動取得 | 既存Worktreeと結果の照合、割当の再取得は局所試験で確認済み。復旧対象を生成して行うStaging通し試験は第2フェーズ。 [Finalizer復旧](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D1-R1/20261207T064444Z-coordinator-runner-finalizer-db-reconciliation.md) |
| Workflow命令 | 旧版の通常起動でも一般Taskの実行が無効なため、既存の試験・注入経路を使うG2の対象。一般Task実行の開発は第2フェーズ。 [Transportの照合](20261208T033257Z-coordinator-g1-transport-evidence.md) |
| 判断待ち通知 | 同じイベントの再送と204後の保存は局所試験で確認済み。署名済みRunnerからStagingへの送信は未確認。 [通知](../../tickets/09-interface-and-artifacts/AWOP-09-22-C3-D0/20261203T164348Z-coordinator-worker-decision-delivery-correction.md) |
| CHECKPOINT命令 | 停止・保存・再送・Lease解放と再開時のWorktree再取得は局所試験で確認済み。署名済みRunnerとStagingを組み合わせた通し動作は未確認。 [Transportの照合](20261208T033257Z-coordinator-g1-transport-evidence.md) |
| 作業ディレクトリ | 既存の登録と利用同意による紐付けは局所試験で確認済み。配布物からStagingのTaskに対する作業ディレクトリの準備は未確認。 [Worktree](../../tickets/05-local-runner/AWOP-05-07-C0/20261203T135029Z-slot-1-attempt-01.md) |
| タスク付き初期解析 | 旧版は通常入口でもTask ID付き開始を拒否する。通常経路の成功を求める移植漏れから外した。通常の初期解析は0.2.7で静的下書きの保存まで実機確認済み。 [初期解析の記録](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md) |
| 統合確認API | 認証済みの候補取得・拒否・確定と履歴保存は実DBで確認し、Staging配布元と同じソースを検証した。Staging上の確定操作は未確認。 [統合確認](../../tickets/09-interface-and-artifacts/AWOP-09-05-C1-I2/20261203T234416Z-coordinator-rust-integration-confirmation-http.md) |
| 取下げ済み依頼の詳細 | 旧集計後の追加。取下げ前の4状態、一覧除外、本人以外への非表示を配布元と同じソースで確認した。Staging上の取下げ操作は未確認。 [取下げ詳細](../../tickets/03-request-contract/AWOP-03-01-D1/20261203T114018Z-coordinator-rust-withdrawn-request-verification.md) |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- `git diff` で `ecd2b5c7` と `4bf524c` の取下げ詳細、統合確認、Checkpoint保存の実装ファイルを比較し、差分0件を確認した。マージ済み `f9c1ecf` と同じTreeの `3b8ce968` は、`4bf524c` に対してExploreの3ファイルが変更されている。
- 旧集計は移行計画10.3節、完了条件は11.2節を直接参照した。試験は既存の実行結果を再利用した。 [先行レビュー](../07/20261207T153725Z-review-g1-migration-acceptance-ecd2-026-slot-1-attempt-02.md)

## Findings

- 切替時にREADYとWAITINGのTask、未決Human Gate、未受領の会話はいずれも0件だった。非空の待機が切替をまたいで保持された証拠は得られていない。
- 今回の並行レビューは計画本文へのアクセスがなく、旧9件の完全照合に至らなかった。Coordinatorが該当節を読み、上表を補った。 [今回の並行レビュー](20261208T103117Z-review-g1-nine-parity-release-acceptance-20261208-slot-1-attempt-01.md)

## Follow-up

- 既存の試験専用経路で不足している署名済みRunnerとStagingの組合せを確認する。第2フェーズと決めた一般Task実行、実行中Codexの切断連動停止、復旧対象の生成が必要なFinalizer通し試験は、その範囲で扱う。
