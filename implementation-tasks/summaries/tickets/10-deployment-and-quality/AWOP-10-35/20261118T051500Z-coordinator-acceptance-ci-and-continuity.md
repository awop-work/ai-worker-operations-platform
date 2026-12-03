# CI 起動の受け入れと Critical DB 準備の比較

- Task: AWOP-10-35
- Worker: coordinator
- Execution Repository: control-plane、runner、web、protocol

DB 容量不足時に無関係な Docker ボリュームを削除しない修正を受け入れた。Worker の確認後、Coordinator が現行入力と隔離コピーの一致を確認し、偽 Docker による正常起動と容量不足の2件を実行した。失敗・スキップは0件で、共通の TAP 判定も通過した。[検証報告](../../../2026-11/18/20261118T050333Z-ci-postgres-volume-safety-20261117-slot-1-attempt-01.md)

C0 の旧来の広いコンパイルと現行の Demo 専用コンパイルを、同じ Node.js 24.22.3、同じ入力と alias 書換え、毎回空の出力先で旧・新・新・旧の順に測定した。コンパイルと書換えの合計は旧20.928秒・23.942秒、現行7.855秒・8.751秒。出力は542件から60件になり、Demo CLI の出力は全試行で一致した。共通の maintenance ビルド、DB 実行時間、Hosted CI は計測に含めていない。

C0 の検証タスクを登録し、元チケットの3条件の網羅を確認した。現行 TAP 判定は、完全な成功を通過させ、空、0件、失敗、スキップ、中断、todo をすべて拒否した。この結果とビルド計測、実 DB の証拠を評価へ追加した。着手評価は未通過で、追加確認候補の確度から具体的に不足した検証を特定できなかった。

Control Plane の既存検証入力1,335ファイルを現行と照合した。差分は Continuity テストだけが読み込む補助ファイル1件だった。[修正済みの Continuity 4件](20261118T044550Z-coordinator-continuity-worktree-results.md)と、影響を受けない[Critical DB 108件](20261118T024314Z-coordinator-critical-full-current.md)、Browser operations 16件、Cancel 11件、WAITING／R4 18件を対応付けた。C11・C15・C20 の統合検証はこの追加根拠で再評価したが、着手基準に達していない。

C6 の過去版の実環境テストには成功記録がある。現行の Runner 配布物は未署名まで検証済みで、C6 の指定する署名済みアプリ、準備済み専用 macOS ゲスト、対応する VM ホスト実行ファイルは対象範囲で確認できなかった。現行版の実環境テストと親チケットの正式受け入れは保留する。[C6 の実環境テスト要件](../../../../05-local-runner/tickets/AWOP-05-11-C6-live-three-repository-gate.md)

正式チケットの未受け入れは C0、C3、C8〜C17、C20。現行セッションでは C0、C8〜C11、C15、C20、C9 互換性修正、Baseline 入力整理の検証または実装タスクが未着手。受け入れ済みの独立レビューと、実装・検証タスクの受け入れは別に記録する。
