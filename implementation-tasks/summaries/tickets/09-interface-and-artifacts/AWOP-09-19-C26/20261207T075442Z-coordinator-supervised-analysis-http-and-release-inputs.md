# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 実Codex提案のRunnerとControl Plane連携、および配布原本の検証
- Outcome: partial
- Execution Repository: runner、control-plane、spec
- Updated At: 2026-12-07T07:54:42Z

## 実行結果

既存の合成Gitリポジトリを使い、Rust Control Planeで初期解析を開始した。認証済みの受領命令でRunnerがGitと同梱解析器を読み、子プロセス制限付きの実Codexが合成モデルから相関付きの提案を受け取った。Control PlaneのHTTP Routeが草案と結果を受理し、PostgreSQLの草案に提案1件が残った。通常APIで草案を確定すると対象ProjectのMapは版0から1に進み、別Projectは版0のままだった。

## 変更Path

- spec `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- `initial_analysis_demo_http` の `synthetic_demo` 1件、対応するRunner試験1件が成功。Control PlaneのSQL 81件を適用した使い捨てDBで実施した。合成モデル要求は1回、対象草案に保存された意味提案は1件。試験後にDBを片付けた。
- Runnerの初期解析起動処理は `process_io.rs` のGit blob `4ee4b47` を使用した。Runner側の試験入口にはCodex起動時だけ試験用のホームと通信制限を適用し、実ホームと合成モデル以外への通信を遮断した。Runner全体を同じ制限で囲った初回試験はモデル到達前に失敗した。
- 仮バージョン `0.2.5` を、固定SHA-256と一致する公式Node `24.22.3` アーカイブから組み直した。`runner-release.sh verify --distribution` に成功し、Nodeとライセンスはアーカイブ原本と一致した。実AppのCLI入口は不正な引数を拒否し、未構成の直接起動は受領 `DISABLED`。同梱解析器は合成TypeScriptのimportと呼び出しを検出し、未解決呼び出しは0件だった。

## Findings

既存の固定Demoの静的試験では未解決呼び出しが19件記録された。旧版とRust版のSupervisorは、未解決呼び出しを含む草案から意味を推定しない。モデル付き正常系には、既存の合成Gitを用いた。署名、Apple公証、Stagingへの反映と実機検証は残る。

## Follow-up

配布元を確定し、署名済みRunnerの初期解析と停止結果の通知をStagingで確認する。一般Taskの実行・Lease・取消しはAWOP-05-11の受入と区別する。
