# review-g1-spec-deployed-operations-delta 実行Summary

- Task: review-g1-spec-deployed-operations-delta
- Worker: slot-2
- Attempt: 3833e146-ec1f-499d-8398-86a535903b3f
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-08T00:44:15.203Z

## 実行結果

既存の配布・インベントリ記録を照合し、初回レビューで未確認だった中央 68291e3 と Staging 実配布の対応、中央 Actions の未実行、Node.js の所有境界を整理した。ファイル変更、外部接続、再試験は行っていない。

## 変更Path

- なし

## 検証

- 指定された3件の既存 Summary を読み取り: 初回レビューの未解決事項を、実配布と配布物照合の記録に基づいて確認した。記録自体を独立に再実行・再検証したものではない。
- git grep at 68291e3 within the declared scope: 固定コミットの Staging Workflow・配布スクリプトに残る Node.js 経路と Rust 向け分岐を確認した。

## Findings

- 報告（未検証）: 観測: [実配布記録](../../tickets/11-release-plan/AWOP-11-02-R2/20261207T151834Z-coordinator-control-plane-merge-staging.md) は、中央 68291e3 の preflight 成功後、Control Plane ecd2b5c7 の Linux amd64 配布物を既存キャッシュから構築し、再梱包とのバイト一致、SHA-256、manifest を確認したと記録する。承認済み Mac から既存 SSH で Staging に配布し、排出、サービス切替、後続のローカル・HTTPS health check、受付再開、稼働 Rust プロセスとリリース先の一致を確認した。切替中の初回ローカル接続は拒否されたが、後続確認は成功した。これは初回レビューで確認した配布実装と実行結果を結び付ける記録である。
- 報告（未検証）: 観測: 同記録によれば、Control Plane 側の Staging 通知は成功した一方、中央の配布 Actions は割り当て可能な Runner がなく、ジョブ開始前に取り消された。実配布は中央 Actions による成功ではなく、上記 Mac からの SSH 実行である。Control Plane の通常 PR CI は別の実行で、成功済み tree とマージ後 tree の一致を根拠に既存結果を採用している。
- 報告（未検証）: 観測: [配布インベントリ](../../tickets/10-deployment-and-quality/AWOP-10-02/20261207T223344Z-coordinator-current-release-inventory.md) は、配布記録に対応する Control Plane アーカイブの JavaScript 実行ファイルと node_modules が各0件で、内容 manifest の86ファイル、移行SQL 81件、Cargo.lock のハッシュを照合したと記録する。97既存操作の保持と Finalizer 復旧操作1件の追加も記録されている。
- 報告（未検証）: 観測: Node.js の境界は Control Plane 配布物全体からの排除を他製品へ拡張しない。固定コミット 68291e3 の .github/workflows/deploy-staging.yml と deployment/staging/remote-deploy.sh には Web・旧 Control Plane 向け Node 経路が残る。requirements/10-deployment-and-quality.md:91 は Web を TypeScript／Next.js と定める。上記インベントリは Runner 0.2.6 の既存 TypeScript 解析関連4ファイルが 0.2.5 と一致し、TypeScript 6.0.3 の既存解析器を使うことも記録する。Rust Control Plane の配布確認は、Web や Runner の Node／TypeScript 依存がなくなった証拠ではない。
- 報告（未検証）: 未解決: 実配布記録が残す G1 の実機条件は、一般 Task の限定実行、Finalizer 復旧、Codex 実行中の停止と再接続である。今回の照合はこれらの完了や本番配布を証明しない。また、再梱包のバイト一致は同一ビルド由来の確認であり、独立した再ビルドの再現性を示すものではない。

## Follow-up

- なし
