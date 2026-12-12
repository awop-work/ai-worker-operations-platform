# Staging Control Plane 再配布（試行5）

2026年11月29日 02:18 UTC、Control Plane `c19e46df` のStaging配布が失敗した。前回と同じワークフロー `6d7197e8` で失敗ジョブを再実行した。[GitHub Actionsの試行5](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46114009183/attempts/5)・[前回の配布記録](../28/20261128T143849Z-staging-control-plane-redeploy.md)

Stagingの設定・マイグレーションの事前確認とLinux amd64向けRustビルドは成功した。配布工程で、稼働中のControl Planeから新規実行の受付停止を示す応答を取得できず、DBマイグレーションの適用とサービス切替の前に停止した。判定はGitHub Actionsのジョブ結果と、同ワークフローの `deployment/staging/remote-deploy.sh` に基づく。[G1の切替条件](../../../../research/migrations/rust/compatibility-matrix.md)
