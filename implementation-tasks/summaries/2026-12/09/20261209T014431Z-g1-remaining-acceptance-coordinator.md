# G1の受入根拠と残件

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T01:44:31Z

## 実行結果

移行計画のG1と章11の完了条件を、既存の配布記録・隔離試験・CIに照合した。5リポジトリの配布元37コミットは台帳に対応し、StagingのRust Control Plane `f9c1ecf` は正常応答と受付再開まで確認済み。公証済みRunner 0.2.7で通常の初期解析とWeb表示も確認済み。一般Taskの5操作には、計画が指定する隔離HTTPSと両配布元の試験結果を使う。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 37コミットの照合と、後続の既存SSH配布を採用した。自動配布待ちの時点の記録は配布後の状態判定に使わない。[配布元の照合](../../tickets/10-deployment-and-quality/AWOP-10-02/20261208T164341Z-coordinator-current-release-and-g2-bases.md) · [通常切替の受入](../../tickets/04-workflow/AWOP-04-13-C1/20261208T163740Z-coordinator-staging-cutover-acceptance.md)
- 通常の初期解析は下書き保存とWeb表示、5操作は混在試験と各版の契約CIを根拠にした。両配布版を組み合わせた5操作の同一実行は記録されていない。[初期解析の受入](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T022245Z-coordinator-staging-draft-web-acceptance.md) · [5操作の検証範囲](../08/20261208T113333Z-coordinator-g1-five-transport-contracts.md)
- API遅延、CPU、RSS、停止は同一VPSのHealth試験に記録済み。Queueと業務HTTPは同じMac・DB・入力で記録済みだが、旧版JitiとRustデバッグビルドの比較。CI全体は実行機、キャッシュ、ジョブ範囲の違いがあり、同条件の比較結果はそろっていない。[VPSの実測](../../2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md) · [Queue比較](../../tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T030510Z-coordinator-queue-loopback-comparison.md) · [CI比較](../../tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T075645Z-coordinator-g1-pr-ci-timing.md)

## Findings

- 稼働中の本番環境がないため、現時点の受入対象はStagingと署名済みRunner。一般Taskの通常起動での実行と、その実行を前提とする実機試験は第2フェーズの判断に従う。
- 既存のStaging受入と、旧実装を外したG2候補のCI・配布は対象版が異なる。G2候補のCI成功、配布、最終受入は未実施。

## Follow-up

- 候補のCIと配布を確認する際に、同条件のCI比較に使える実行機・キャッシュ・対象ジョブ・計測境界を記録する。
