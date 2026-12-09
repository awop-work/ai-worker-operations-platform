# review-g2-required-ci-demo-replacement 実行Summary

- Task: review-g2-required-ci-demo-replacement
- Worker: slot-1
- Attempt: 3c293700-3640-4bb9-94b2-7b2bd13f4e39
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T12:05:03.414Z

## 実行結果

現行ローカル候補は旧合成Demoの必須PRチェックをまだ置換できない。Rust合成試験は手動実行専用で、旧試験との検証条件にも差がある。G1受入とRust実CIの成立までは旧チェックの撤去を保留する。ファイル変更、試験、配布、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 3dc0c73554354d78095da29ef63d72f339b6bad8。対象workflowに未コミット変更、Rust試験とcomposite actionに未追跡ファイルがある。
- git log および git show 26d9455:.github/workflows/ci.yml: ローカル履歴の旧CI 26d9455でも合成Demoはcritical_database_gatesに登録されている。現行作業ツリーを候補として比較した。
- git cat-file -t 52dbf821: ローカルに該当オブジェクトがなく照合できない。GitHub上の確定候補との対応確認はCoordinatorの担当。

## Findings

- 報告（未検証）: 観測：旧入力は固定日時・固定内容のGit commit b075edd39ccf290512ad3d4d66975d544248bca0で、Rustも同じ10ファイルとcommitを作る（tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts:9、:38、:54、crates/awop-control-plane/tests/initial_analysis_demo_http.rs:97、:458、:521）。Rustはさらにoriginを設定する（同:522）。旧解析はbase・target commit、提案19件、unsupported/unconfirmed各0件を直接検証する（tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:153）。Rustは保存草案のbase commit、19ノード、package.jsonを検証するが、target commitとunsupported/unconfirmed各0件の明示的な検証は候補内に見当たらない（Rust試験:379）。
- 報告（未検証）: 観測：旧試験はDEMO作成コマンド、通常ProjectのHTTP作成、DEMOの自動Commit・Push・Draft PR各ON、STANDARDの各OFF、Admin Membershipを検証する（demo-initial-analysis-flow.ts:260、:290、:304、:441）。Rust合成試験はコマンドで2件ともDEMOを作成するため、通常Project作成と設定差、Admin Membershipの直接照合はこの試験にはない（initial_analysis_demo_http.rs:135）。同workflow内の別のproject_creation_http実DB試験は存在するが、その内容の同等性は指定された読取範囲から判定できない（.github/workflows/ci.yml:204）。
- 報告（未検証）: 観測：旧試験はRunner credential発行、repository認可、setupのPAUSED/NOT_READY、接続後のAVAILABLE/READY、production compositionを通す（demo-initial-analysis-flow.ts:341、:357、:365、:376、:397、:415）。RustはRunner sessionとbindingをSQLで事前投入し、setup・準備通知前後と期限切れ時の拒否、PAUSED維持をHTTPで検証する（initial_analysis_demo_http.rs:181、:189、:241）。これは準備通知を含む別の入力・状態遷移であり、旧認可・接続・AVAILABLE検証の完全な対応とは断定できない。
- 報告（未検証）: 観測：CLI不在の409と理由、開始202、claim、草案読取、SUBMIT/CONFIRM、対象Map 0→1、別ProjectのMap・解析・草案・Task非混入には対応がある（demo-initial-analysis-flow.ts:451、:477、:483、:524、:535、:569；initial_analysis_demo_http.rs:223、:297、:314、:379、:400、:402、:423、:442）。旧はCLI不在直後のbindingとdraftが0、claimのproject/repository/base SHA、保存draftのDRAFT状態とrepository、CURRENT Mapがちょうど1件であることも直接検証するが、Rust候補ではそれらの明示的な同等アサーションを確認できない。RustのCURRENT Mapは非空で全件のcommit一致を検証する（Rust試験:425）。
- 報告（未検証）: 観測：旧公開草案はsource root、一般的なローカルパス、browser session material、Runner credentialの非混入を確認する（demo-initial-analysis-flow.ts:524）。Rustはfixture directoryとRunner認証materialの非混入を確認し、さらに.envノード除外を検証するが、browser session materialと一般的なパスパターンの非混入は明示的に確認していない（initial_analysis_demo_http.rs:379、:387）。旧は独立schemaを作り破棄し、Rustは専用の空awop_demo DBを使用する（旧helper:145、:177、:576；Rust試験:111、:123）。
- 報告（未検証）: 観測：通常PRではrust_contractとcheckが動くが、固定Runner取得、macOS ARM64選択、Runner bundle構築、合成試験はworkflow_dispatchかつ入力trueのときのみ実行される（.github/workflows/ci.yml:3、:23、:34、:47、:105、:154、:169）。actionは非root Darwin ARM64、DBとRunner入力を要求し、親テスト1件の実行結果を検査する（.github/actions/run-rust-synthetic-demo/action.yml:22、:36）。固定Runner取得には既存PRへの新たな権限を推定できないdeploy keyが必要である（ci.yml:47）。手動成功はPRごとの必須チェック成功と同義ではない。
- 報告（未検証）: 観測：旧合成試験はPR専用Critical database gatesの多数のDB試験の1行であり、同ジョブには別のResult continuation gateも残る（ci.yml:363、:390、:418、:420）。Rust側にもproject creation、認証、競合、restore等のDBチェックが残る（ci.yml:181以降）。手動専用のRequest intakeおよび3群Database gatesは別である（ci.yml:434、:480）。
- 報告（未検証）: 提案：G1受入、対象候補の実CI、既存権限で通常PRごとに固定Runner・bundleと互換macOSを利用できること、および不足条件の補完または別の必須試験による対応が確認されるまでは、旧合成行を残す。成立後に外す最小単位はci.yml:418の合成試験登録であり、Critical database gates全体や他のDB試験ではない。必要なビルド手順を削れるかは他の残存試験の依存確認後に判断する。
- 報告（未検証）: 未解決：通常PRにおける固定Runner取得権限と非root macOS ARM64の可用性、実CI結果、別の必須Rust試験が上記不足条件を保証するかは未確認。仕様Ticketは固定Demo受入と合成CI回帰を明確に分離する（implementation-tasks/11-release-plan/tickets/AWOP-11-02-R2-demo-creation-and-acceptance.md:39、:42、:43）。compatibility-matrix.md:223、:231、:233、:237は過去の検証記録と未解決事項であり、今回の候補実行の証拠ではない。

## Follow-up

- CoordinatorはGitHub上の52dbf821と今回のローカルHEAD・未コミット候補の対応、および対象CI結果を確認する。
- 通常PRで既存の権限だけを使う実行経路と、列挙した不足条件の必須チェック上の対応を確認する。
