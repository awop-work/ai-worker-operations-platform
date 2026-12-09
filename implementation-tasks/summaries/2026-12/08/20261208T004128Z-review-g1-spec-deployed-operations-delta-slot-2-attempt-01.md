# review-g1-spec-deployed-operations-delta 実行Summary

- Task: review-g1-spec-deployed-operations-delta
- Worker: slot-2
- Attempt: 9b336e98-b024-487b-b508-1cef82ad807f
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-08T00:41:28.302Z

## 実行結果

中央リポジトリの M0 c4d13d8 から配布入力として指定された 68291e3 までを first-parent と対象ファイルで確認した。現行ローカル HEAD は 1b4d7967 で、68291e3 の祖先にあたり、実配布入力とは異なる。指定範囲の証拠だけでは ecd2b5c7 の実配布、中央 Actions の実行有無、既存 SSH による手動作業を確認できなかった。

## 変更Path

- なし

## 検証

- git log --first-parent --oneline c4d13d8..68291e3: 差分の履歴を確認。外部取得や試験の再実行は行っていない。
- git diff --stat c4d13d8 68291e3 -- <指定範囲>: 配布 Workflow、Staging／Production スクリプト、Rust 移行資料および deployment fixture の変更を確認。
- git rev-parse HEAD c4d13d8 68291e3 ecd2b5c7: 中央の HEAD、M0、配布入力は解決できた。ecd2b5c7 は中央リポジトリでは解決できず、対象 Runtime の履歴は指定読取範囲外のため確認していない。

## Findings

- 報告（未検証）: 観測: first-parent では df512a9a が Rust 配布・切替検査を導入し、6d7197e8 が環境のマージコミットからのビルドに変更、eec7d3cb が手動 dispatch 経路を削除した。その後 4de47f09 が G1 向け検査、8a83edd7 が Rust preflight、39ecf410 と a0f238dd が Rust 配布時の Node bootstrap 撤去、68291e3 が macOS の preflight chmod を修正した。対象は .github/workflows/deploy-staging.yml、deployment/staging/ および scripts/deployment/。
- 報告（未検証）: 観測: 68291e3 の .github/workflows/deploy-staging.yml:217 と :416 は Rust build action を呼び、deployment/staging/remote-preflight.sh:50 は manifest と実行ファイルの checksum を照合する。deployment/staging/remote-deploy.sh:204 は成功済み preflight を配布対象と照合し、:979 は migration plan を再検証する。これらは実装の存在を示すが、当該配布での実行成功を単独では証明しない。
- 報告（未検証）: 観測: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02-C0/20261127T064557Z-coordinator-rust-locked-release-build.md は固定依存での workspace test 143件、隔離 PostgreSQL 回帰18件、deployment test 123件の成功を記録する。一方、同一ビルド由来のアーカイブ一致は最終修正前の成果物に限られ、最終ソースの Linux 再ビルドは中断と明記されている。この記録だけで最終配布物の再現性を主張できない。
- 報告（未検証）: 観測: docs/migrations/rust/compatibility-matrix.md:127 は別の Rust Control Plane f72d5ef1 の Staging 配布と受付再開を記録するが、指定された ecd2b5c7 や中央 68291e3 との結び付きを示していない。同文書:129 の隔離 DB 切替検証も公開環境の切戻し成功とは区別されている。
- 報告（未検証）: 観測: docs/migrations/rust/compatibility-matrix.md:117 は G1-A の TypeScript Control Plane 先行配布経路を記載し、:139 は G2 まで旧 TypeScript Control Plane のビルド・配布・切戻し経路を保持するとしている。Web の TypeScript 配布は継続する。これは経路の存在を示し、ecd2b5c7 での利用を示すものではない。
- 報告（未検証）: 未解決: 指定範囲の Summary には ecd2b5c7 と 68291e3 の配布上の対応、中央 Actions が実行されなかったこと、既存 SSH を使った手動手順の証拠を確認できなかった。Rust CI や build action の詳細本体も指定読取範囲に含まれないため、CI 成功と実配布の対応を判定できない。

## Follow-up

- ecd2b5c7 の実配布記録、中央 Actions の実行状況、SSH 手動作業および最終成果物の digest を記録した既存資料の所在と、必要な読取範囲を提示してください。
