# review-g2-rust-prod-entrypoints-20261205 実行Summary

- Task: review-g2-rust-prod-entrypoints-20261205
- Worker: slot-1
- Attempt: c82c83e0-b88f-4213-b9bc-8377c9cc2616
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-05T02:09:04.164Z

## 実行結果

ローカルのワークフローと移行記録を照合し、現行の配布入口、Node依存、G2撤去候補を整理した。呼び出し先の一部が指定読取範囲外のため、全配布手順の追跡と手動経路の無効性は確定できない。外部の公開状態、CI実行結果、VPS状態は未確認。

## 変更Path

- なし

## 検証

- git diff --check: spec、control-plane、runner、protocolの各ローカル作業ツリーで成功。テストや配布は実行していない。

## Findings

- 報告（未検証）: 【現行ソースの版】各作業ツリーのHEADはspec 1b4d7967a89e55a57ed8a07c58ef19822430d8a9、control-plane 3dc0c73554354d78095da29ef63d72f339b6bad8、runner 1699715a3367d5f2b5e7314d115b98911a1da718、protocol eaacd145ee06f1aa9df8fdc32804e6f928b8a768。いずれも未コミット変更があり、本報告はHEAD単体ではなく現在の作業ツリーに基づく。
- 報告（未検証）: 【旧記録との区別】specのdocs/migrations/rust/baseline.jsonはM0基準を記録し、feature-inventory.md:127-137は2026-11-30時点のControl Plane c81dc98fと中央2f19b3adを対象とする。当時の「dev/start/build/checkはNext」という記述は現在のcontrol-plane/package.jsonには当てはまらず、現行の各コマンドはRustを起動・検査する。過去の配布記録やラベルだけで現行経路を判定しない。
- 報告（未検証）: 【Control Plane配布】control-plane/.github/workflows/notify-production-deploy.ymlはmain向けPRのマージ時に通知元リポジトリと完全なマージSHAを中央へ渡す。中央の.github/workflows/deploy-production.yml:46-62,86-145,421-448は対象を解決し、リポジトリ一致、40桁SHA、mainの祖先であることを確認して対象コミットをチェックアウトし、RustのLinuxビルドと配布を呼ぶ。Stagingも対応するワークフローでRustを選ぶが、control-plane/.github/workflows/notify-staging-deploy.ymlは通知を行わないretiredジョブである。
- 報告（未検証）: 【手動入口の未解決事項】中央のdeploy-staging.yml:4-17,64-66とdeploy-production.yml:4-17,64-66はいずれもworkflow_dispatch入力を公開している。Stagingのbuild条件はmainとリポジトリを確認し、Productionはさらに有効化変数を要求する。通知元とSHAの検証はあるが、通知からの起動と人によるdispatchを区別する条件はこれらの箇所には見えない。したがって、ユーザーが無効化した手動経路が再び利用可能でないことはローカル定義だけでは確認できず、権限や環境保護の外部設定も未確認。中央配布ワークフローにpromotion artifact uploadは見当たらない。
- 報告（未検証）: 【残るNode境界】両中央配布ワークフローのvalidateはnpmで配布検査・TypeScriptテストを実行し、buildは対象情報のNode処理とNodeランタイム準備をControl Planeにも実行する。Webのnpmインストール、ビルド、Node同梱は維持対象。Control Plane向け共通Node準備とpreflightへのNode引渡しは移行対象の候補だが、呼び出し先が読取範囲外のため安全な除去条件は未確定。参照: spec/.github/workflows/deploy-production.yml:29-41,81-94,147-178,250-273,279-314、およびdeploy-staging.ymlの対応箇所。
- 報告（未検証）: 【Runner配布】runner/.github/workflows/runner-release.yml:34-109,117-174はnpm依存導入・型検査・ビルド、Rustビルド、固定Node取得、npm経由のbundle／署名／検証とRunner配布物のhandoff uploadを定義する。runner/xtask/src/assemble.rs:171-201とpackage.rs:13-18はNode、TypeScript解析bridge、TypeScriptライブラリ、Keychain bridgeを配布物に含める。解析bridgeとSwift runtime境界は保持し、npmによるrelease orchestrationや旧Runner検査だけを別途移行候補として評価する。Runnerのhandoff uploadは中央配布のpromotion uploadとは別物。
- 報告（未検証）: 【CI撤去候補と依存】protocol/.github/workflows/ci.yml:13,53-69は旧固定版11c5bc6を取得・ビルドして比較器に渡す。spec/docs/migrations/rust/feature-inventory.md:204-208は固定版比較の撤去をG2対象とし、現行TypeScript生成バリデータ、共通fixture、Web向け公開契約の検証を維持すると記載する。比較器への依存を切り分けてから撤去する候補である。
- 報告（未検証）: 【Control Plane CI】control-plane/.github/workflows/ci.yml:18-27,226-290ではRust checkの後に、PR向けのTypeScript実DBゲート21ファイルと結果継続ゲートが残る。task-workflow-continuity.yml:31-54にもPrisma生成とTypeScript実DBテストがある。feature-inventory.md:137-141は認証解除の競合・途中失敗や結果継続に未照合のケースを記録している。Rust側で失敗検出と実DB検証の対応を個別に実証するまで、一括撤去は推奨しない。
- 報告（未検証）: 【小さな次バッチの提案】中央のscripts/deployment/control-plane-rust-release.tsを対象に、まず全呼び出し元を確認し、残る型依存を移す。現行のclean-deploy.test.ts:20-35は同ファイルから型だけを参照し、実行はscripts/awop-opsに委ねる。旧packagerの削除可否は範囲外の呼び出し元とコンパイル設定を確認した後に判断する。通知元・SHA検証、Web配布、手動経路の条件を変更しない小さな境界として扱える。
- 報告（未検証）: 【読取範囲の制約】指定されたcontrol-plane/crates/awop-dbは存在しない。現行package.jsonはawop-dbバイナリを参照するが、その実装は指定範囲外であり、移行SQLの実行や旧Prisma互換の詳細は確認していない。中央の配布manifest、composite action、deployment shell実装、Runnerのpackage.jsonも指定範囲外のため、推移的なNode依存、共有manifest、active routeの全件は確定していない。

## Follow-up

- 完全な追跡には、specのdeployment、.github/actions、scripts/awop-opsとtools/awop-ops、control-planeのawop-db実装、runnerのpackage.jsonおよびrelease実装を読取範囲に追加する。
- 人による中央workflow_dispatchの可否と現行の公開・CI状態は、対象サービスと操作範囲について別途明示的な許可を得た後に確認する。
