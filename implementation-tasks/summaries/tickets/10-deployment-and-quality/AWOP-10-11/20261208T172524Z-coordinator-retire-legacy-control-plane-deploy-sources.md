# AWOP-10-11 旧Control Planeのビルド分岐と起動設定の撤去

- Worker: Coordinator
- Attempt: 手動記録。Control Plane `f9c1ecf` と中央 `68291e3` の統合候補
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T17:25:24Z

## 実行結果

Control Planeリポジトリに残っていたNode専用systemd unitを削除し、運用文書の参照と起動設定の検査を、実際の配布で使う中央のunitへ移した。旧必須DBジョブだけが読むDEMO用TypeScript設定も撤去候補に含めた。既存SQLのマイグレーション履歴は引き継ぐ。

中央のStaging・本番ワークフローでは、配布対象の解決時にWebがNode、Control PlaneがRustに決まる。Web専用の依存導入・ビルド・梱包に残っていた旧Control Plane用の分岐とPrisma実行を削除した。旧TypeScriptの移行・互換性プローブの撤去候補と同じ差分にまとめた。

## 変更Path

- Control Planeの `deployment/staging/systemd/awop-control-plane.service`、`docs/dev/staging-services.md`、`tests/unit/awop-10-11-staging-services-config.test.ts`、`tsconfig.critical-database-demo.json`
- 中央の `.github/workflows/deploy-{staging,production}.yml` と `scripts/deployment/` の対象試験、旧TypeScriptプローブ2本
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Control Planeの既存Staging設定試験11件が成功。Web、Caddy、PostgreSQL、OAuth設定、Safety Worker、診断の既存検査を維持した。
- 中央の実配布用systemd unitで、起動ユーザー・停止時間・PostgreSQLとの起動順と権限、認証情報の配置を確認する試験1件が成功。配布ワークフローの対象6件、YAMLと実行ブロックのBash構文、差分検査も成功した。
- 統合候補のGit treeはControl Planeが `5759994120fb3ebe227aac9cd988c6001313f9eb`、中央が `22ed786c2b48fbc84da101bf628b7e2106ea178f`。

## Findings

- Rust実DBへの置換候補を当てた後も、Control Planeの手動DBジョブ2系統と局所の負荷計測は旧TypeScriptを参照する。中央の既存配布スクリプトには旧配布物を扱う互換分岐が残る。
- 統合候補はローカルで作成した。GitHub ActionsとStagingへの反映は未実施。

## Follow-up

- 手動試験と計測で維持する条件をRustで確認し、旧業務実装、Prismaの実行入口、中央配布の旧ランタイム分岐を撤去する。
