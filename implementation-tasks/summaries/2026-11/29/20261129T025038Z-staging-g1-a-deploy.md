# G1-AのStaging先行配布

2026年11月29日 02:50 UTC、GitHub Actionsの実行 `46216704067` で、Control Plane `c19e46df` のTypeScript互換版をStagingに配布した。配布ワークフローはspecの `main`（`c5043cd6`）、手動配布対象は `g1-a`。Stagingの事前検査、Linux amd64ビルド、配布ジョブが成功した。配布スクリプトは切替後のローカルとHTTPSのヘルスチェック、マイグレーション状態の再確認を通過した。[配布結果](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46216704067/job/141203302122)

今回完了したのは互換版Control Planeの配布まで。Rust Runnerを使う限定Taskと切戻しはG1-Aの後続検証に残る。[G1の受入条件](../../../../research/migrations/rust/compatibility-matrix.md)
