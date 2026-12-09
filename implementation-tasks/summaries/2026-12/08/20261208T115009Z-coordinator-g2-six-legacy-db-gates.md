# G2のブラウザ統合試験と旧DBゲートの照合

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v17`
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:50:09Z

## 実行結果

Control Planeの候補をまとめ、共有ブラウザ統合試験を専用PostgreSQLで確認した。初回は、大きな解析下書きの確認後に結果の受理を期待する箇所で拒否された。結果受理には準備状態の有効期限があるため、期限切れでは拒否し、現セッションの準備状態を更新した後に同じ結果を受理する条件を明示した。

旧Critical database gatesの21ファイルを照合し、認証、Repository設定、Runnerの自己解除、コメント保存とAPIの2件、Human Gateの計6件を外す差分を作った。Rustの必須DBジョブと旧ジョブの残り15ファイルは差分適用後も実行対象となる。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `.github/workflows/ci.yml` の6件分は別の撤去候補。

## 検証

- `session_http_matches_cookie_csrf_and_persisted_transition` は修正した候補で1件成功、失敗・スキップ0件。対象Clippy、Rustフォーマット、基準tree `ce546746` へのパッチ適用検査が成功。
- 6件を外す差分の適用を検査し、YAMLで旧対象が15件、Rustの必須DBステップが実行対象に残ることを確認した。

## Findings

- 旧DBゲートの対応表で挙げた未確認条件のうち、旧Cancelの受付は旧Repository直呼びの試験があり、旧BrowserやRunnerの公開呼び出しは特定できなかった。Rustの後続処理の成功を受付の証拠にはできないため、該当する旧試験を維持する。 [21ファイルの比較記録](20261208T114225Z-review-g2-cp-legacy-gates-closure-v16-slot-1-attempt-01.md)

## Follow-up

- 残り15ファイルは、既存のRust証拠が使える条件と追加検証が必要な条件を照合する。候補をまとめた必須CIの実行結果を確認してから、旧ゲートの撤去を受け入れる。
