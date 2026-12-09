# review-g2-rust-deployment-legacy-paths 実行Summary

- Task: review-g2-rust-deployment-legacy-paths
- Worker: slot-2
- Attempt: 937cc2ac-ac2c-415f-aa87-174a040dd93d
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-06T19:53:49.553Z

## 実行結果

現行ワークツリーでは、両環境のRust Control Plane配布はRustの移行計画・適用を使う一方、VPS上の配布前検査と配布にはNode処理が通常経路として残る。旧Control PlaneのPrisma処理は主に旧版への切戻しや旧版配布の分岐に残る。実装修正の候補を先に整理できるが、旧版経路の撤去はG1受入後とし、実配布・リモート状態は未確認。

## 変更Path

- なし

## 検証

- git status --short、対象範囲のgit diff --stat、rg・ソース読み取り: 現行差分と呼び出し条件を確認。テスト、外部接続、実配布は契約に従い実行していない。Gitの差分統計は取得できたが、サンドボックス内の一時キャッシュ作成警告が出た。

## Findings

- 報告（未検証）: 観測: Stagingは .github/workflows/deploy-staging.yml:213、:235、:408、:428 でRustの事前検査用バイナリ、preflight、Rust release、deployの順に進む。本番も .github/workflows/deploy-production.yml:210、:232、:405、:425 で同順。本番配布ジョブはmain、対象リポジトリ、配布有効化変数などの条件を要する。対象解決では tools/awop-ops/src/release.rs:142 がControl Planeをrust、Webをnodeに割り当てる。共通actionの内部は指定読取範囲外のため未検証。
- 報告（未検証）: 観測: 両環境ともControl Planeのローカルpreflightは deployment/staging/preflight.sh:91 と deployment/production/preflight.sh:91 からawop-nodeとawop-dbを転送し、Rustのcontrol-plane-preflightでマニフェスト等を結合する。VPS側では各remote-preflight.sh:176のrecord_releaseが通常時・終了時にbootstrap Nodeを呼び、:335-361ではawop-db plan-preflight-localの結果をNodeで検証・整形する。したがってRust CPの通常preflightにもNodeは必要。scripts/deployment/clean-deploy.test.ts:1418、:1483 はバイナリ改変・不正計画の拒否と、ローカルNodeなしでの転送結合を検証するfixtureであり、VPS上のNode撤廃を示すものではない。
- 報告（未検証）: 観測: 両環境のdeploy.sh:37-39はDEPLOY_TARGET=control-planeならRust validatorを使い、ローカルNodeの実行を回避するが、:27ではawop-nodeを必須とする。VPS側の deployment/staging/remote-deploy.sh:18-41 および deployment/production/remote-deploy.sh:17-40 はNodeを検証・起動してmanifestを解析する。各remote-deploy.shのrecord_release、migration plan照合、archive／migration整合検査などでもRustの通常配布中にNodeが実行される。Rust側の移行処理自体はrun_rust_dbを介しplan-local、apply-planned-local、check-localを使用する。fixture scripts/deployment/clean-deploy.test.ts:1004 と :1531 はRustの配布・昇格経路とローカルNodeなしのwrapperを扱うが、前者の実行ファイルはfixtureであり実VPS配布の証拠ではない。
- 報告（未検証）: 観測: 旧Control PlaneのPrismaは通常のRust移行適用には使われない。ただし各remote-deploy.shのrollback_after_application_failureでは、起動またはhealth失敗後、記録・互換性などの条件を満たし、直前のControl Plane runtimeがnodeなら、旧リリースのPrisma migrate statusを切戻し前後に呼ぶ。根拠は deployment/staging/remote-deploy.sh:464、:502、:548-565、:615-633 と deployment/production/remote-deploy.sh:483、:522、:571-584、:637-652。既存fixtureには互換性確認、保留migration時の停止、不明な旧schemaの拒否がある（scripts/deployment/clean-deploy.test.ts:1959-2009）。
- 報告（未検証）: 観測: Stagingのremote-deploy.sh:424-436、:896、:975、:1065、:1128 にはNode版Control Planeの配布・Prisma検証・移行・戻し分岐が残る。本番にも対応する旧runtime分岐がある。ただし通常workflowの対象解決はControl Planeをrustとするため、これらを通常のRust CP配布の移行処理とは数えない。Node版の引数や直接呼出しでの到達性全体は指定範囲内だけでは確定しない。
- 報告（未検証）: 観測: workflowのNodeセットアップ、npmによる配布検査、Webのビルドと配布は引き続き必要な範囲がある（.github/workflows/deploy-staging.yml:29-41、:175-176、:266-301、.github/workflows/deploy-production.yml:29-41、:172-173、:263-298）。単にNodeが登場することを旧Control Plane経路の証拠にはできない。
- 報告（未検証）: 提案・着手順: まず両環境の通常Rust CP経路で残るVPS側Node依存を、preflightの記録・計画照合、次にdeployのmanifest・記録・artifact照合の順に対象化し、同じ失敗停止・記録・権限・整合性条件を維持する。既存fixtureを変更対象に対応させ、両環境の正常・改変・失敗経路を確認する。これは観測された残処理に基づく修正候補であり、Node全面撤廃を既定要件と断定するものではない。
- 報告（未検証）: 提案・待機: docs/migrations/rust/compatibility-matrix.md:141 はStagingと署名済み配布物の受入後に旧TypeScript Control Planeのビルド・配布・切戻し経路と比較器をG2で撤去し、Webは継続すると定める。G1受入前に旧版切戻し分岐を削除しない。同文書:133は公開Stagingを旧版へ切り戻す試験と旧アーカイブ確保を受入条件から外している。:145は配布物とソースの直接照合および実タスク試験が残ると記録する。
- 報告（未検証）: 未確認: 同matrix:175-177には両環境のローカル検証と隔離PostgreSQLでの8ケース比較の記録があるが、対象の現行ワークツリーを実Staging・本番へ配布した証拠ではない。実際の稼働版、旧リリースの保存状態、CI結果、G1承認および実配布後の挙動は今回確認していない。

## Follow-up

- なし
