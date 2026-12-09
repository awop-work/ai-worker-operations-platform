# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／プロジェクト初期解析の下書き復旧
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-08T01:30:38Z

## 実行結果

配布Runner 0.2.6のソース `70cb1fa` を基に、未解決呼び出しがある場合も静的な下書きを返す修正を検証した。未解決件数が正であれば意味提案を見送り、設定済みSupervisorの経路でも所有者確認と再認可を経て下書きを送信する。未解決の呼び出しは件数に残す。Mapへの反映には管理者の確定操作が必要。

旧TS版では `awop-demo` のコミット `504a6944` で、未解決19件を含む下書きを受領・確定できた。配布Rust版は、意味提案が設定されていると、提案の準備段階で未解決件数を理由に解析全体を失敗扱いにした。旧TS版にも設定済みの意味提案に同様の起動条件があったため、旧版の記録で確認できるのは静的解析と下書きの確定まで。 [旧TS版の実Demo受入](../AWOP-09-19-C19-R10/20261006T181300Z-root-acceptance.md)

## 変更Path

- `crates/awop-runner/src/analysis/handler.rs`
- `crates/awop-runner/src/runtime/initial_analysis.rs`

Runnerの修正差分は共通基盤の作業領域に保持した。ベースは `70cb1faaa118e353cae825a7034acfd6b4cff652`、パッチのSHA-256は `15d87a0c62a7346c5f0d863448078efca78aa5c27f19bf70380d2a4c5e5a3a67`。

## 検証

- 修正前のRunnerで新規回帰1件が失敗し、`RECEIVED` の代わりに `SAFE_STOPPED` が返った。修正後は `cargo test --locked --offline -p awop-runner --lib initial_analysis -- --test-threads=1` が16件成功。実Demo用の試験1件は別実行。未解決0件での提案、応答再送、停止保留も確認した。
- 既存の実Demo試験で、保存済みのControl Plane claimを試験用の時計で再生し、配布0.2.6同梱の解析器と実Gitツリー `504a6944` を使った。Supervisor設定に提案起動を検出する試験用実装を指定。1件成功し、下書き18ノード、未解決19件、import 9件、call 7件を確認。静的コードグラフ全体は既存の提案なし下書きと一致した。試験用の差分は本修正に含めていない。
- `cargo test --locked --offline -p awop-runner --lib -- analysis::handler:: analysis::supervisor:: analysis::transport:: --test-threads=1` が3件成功。認可時の停止分類、停止未確認時の送信保留、既存の再送を確認した。
- `cargo fmt --all -- --check`、`git diff --check` 成功。

## Findings

読み取り専用レビュー `review-g1-static-draft-boundary` の報告を受け入れた。Jevの修正要否は参考にし、Coordinatorは配布版で崩れていた静的下書きの保存を修正対象と判断した。実装と試験の確認は上記のとおり。 [レビュー報告](../../../2026-12/08/20261208T012618Z-review-g1-static-draft-boundary-slot-1-attempt-01.md)

| 判断対象 | Jevの結果と追加確認 |
| --- | --- |
| 旧版の実Demo記録（finding-2） | `UNRESOLVED`。要件確認の助言も閾値未満。実Demo受入記録は静的な下書きの保存を裏付ける。意味提案の起動記録は確認できない。 |
| 下書き消失の修正要否（finding-3） | 再評価も `REQUIRED_FIX` で閾値未満。根拠の不一致を確認する助言も閾値未満。確認した要件、配布版の失敗、修正版での実Demo再生の間に具体的な矛盾は確認できなかった。 |
| 提案を見送る条件と再認可（finding-4・5） | `UNRESOLVED`。要件確認の助言も閾値未満。レビュー時点は修正案のため、候補の条件分岐と再認可を追い、未解決0件の提案と認可時の停止分類の試験結果を確認した。 |
| 否定系の追加（finding-6） | `UNRESOLVED`。追加確認の助言は生成されていない。既存の条件に変更がないことと対象試験3件、再送・停止保留を含む解析試験の結果を確認した。 |
| 提案なし下書きの受入（finding-7） | `UNRESOLVED`。実装確認の助言は閾値未満。Control Planeの同じ固定Demoで過去に保存と確定が成功している。修正版のStaging受入は未実施。 [既存の固定Demo試験](../../11-release-plan/AWOP-11-02-C1/20261207T090353Z-coordinator-c1-pinned-runner-regression.md) |

## Follow-up

修正版Runnerを配布し、Stagingの `awop-demo` から通常の初期解析で下書きが保存・表示されることを確認する。今回のローカル試験では意味提案を起動していないため、実Codexの停止・再接続は未検証。
