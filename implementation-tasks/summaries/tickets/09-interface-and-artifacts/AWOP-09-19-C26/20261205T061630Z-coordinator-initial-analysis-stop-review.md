# AWOP-09-19-C26 初期解析の中断結果と通常起動

- Worker: coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T06:16:30Z

停止確認を注入した試験で結果の保存と再送が成立した。通常起動で停止確認を生成する経路と、同一命令を認証済みの新しいセッションに再発行した場合の再送が残る。

| 指摘 | Jevの判断 | 根拠とCoordinatorの判断 | 次の確認 |
|---|---|---|---|
| 1. 通常起動の停止観測 | REQUIRED_FIX（0.83） | `runtime.rs` と `analysis/git_snapshot.rs` の通常起動では観測器が渡らない。修正が必要。 | 通常のGit・ブリッジ・Supervisorで同じ停止根拠を用意する |
| 2. 子プロセス群の観測範囲 | REQUIRED_FIX（0.68）、確認先 IMPLEMENTATION（0.42） | `process/supervisor.rs` のプロセス群確認だけでは、離脱した子孫の終了を確認できない。 | 別グループへの離脱と再親化の扱いを確認する |
| 3. 既存試験の注入値 | REQUIRED_FIX（0.25）、確認先 VERIFICATION（0.38） | `runtime/initial_analysis.rs` の成功試験は空の観測結果を注入する。実環境の証拠が不足している。 | macOSの通常起動で実際のプロセス観測を確認する |
| 4. 未完了Journalの復旧 | REQUIRED_FIX（0.73） | `analysis/transport.rs` は未完了の同一命令に結果を作らない。停止を確認した根拠がある場合の復旧が残る。 | 確認できた停止と確認できない停止を区別する |
| 5. セッション更新後の再送 | REQUIRED_FIX（0.13）、確認先 REQUIREMENTS（0.42） | `runner_initial_analysis_claim.rs` は現在のセッションに同じ有効な命令を返す。Runner側の追加確認が保存済み停止結果の再送を拒否している。 | 現在の認証済みセッションによる同一命令の再発行で確認する |
| 6. 草案の送信不明と停止不明 | UNRESOLVED（0.20）、確認先 IMPLEMENTATION（0.45） | 旧 `initial-analysis/runner.ts` とRustの `analysis/transport.rs` で保存のタイミングが異なる。公開結果の違いは未確認。 | 草案と結果の各ACK喪失を同じ試験で確認する |
| 7. 本番の停止証拠 | UNRESOLVED（0.36）、確認先 REQUIREMENTS（0.22） | 現行の起動処理とプロセス管理に、再起動後まで完全な子孫を追跡できる証拠が見つかっていない。 | 所有権に結び付く観測または隔離を調査する |
| 8. 一括macOS試験 | UNRESOLVED（0.47）、確認先 VERIFICATION（0.39） | レビューは試験計画を示した。実装後の通常起動と結果再送は未検証。 | 実際の停止確認で受入条件を実行する |

指摘1・4以外の修正要否と、自動で提案された確認先はすべて閾値未満だった。Coordinatorは通常起動のソースと接続先の契約に基づき、残る検証を指定した。
