# portproof-spec-deploy-inventory 実行Summary

- Task: portproof-spec-deploy-inventory
- Worker: slot-2
- Attempt: 96831595-8e52-4668-a463-1d17b7da8a4d
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-30T11:56:07.835Z

## 実行結果

指定範囲を2つの固定版で静的に追跡した。5745daeaでは一部の入口がRust CLIへ移ったが、通知元選択、テスト、互換性probe、Web起動にはNodeまたはTypeScript由来の実行が残る。load probeの入口は指定された読込範囲では特定できなかった。

## 変更Path

- なし

## 検証

- git rev-parse --verify c4d13d8b^{commit}; git rev-parse --verify 5745daea^{commit}: 両固定版を確認。Gitは読み取り専用環境で一時キャッシュを作成できない警告を出したが、コミットの解決と後続の静的読取は成功した。
- git ls-tree、git show、git grepによる指定範囲の静的調査: 実装、テスト、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測: c4d13d8bのpackage.json:11-19では、local:configure、local:https、local:webがTypeScriptをコンパイルして生成JavaScriptをNodeで実行する。test:deployment、test:deployment:migrations、test:deployment:compatibilityも同様にtscとNodeを使う。package.json:20-25のdeploy:*は各環境のdispatch.shを呼ぶ。
- 報告（未検証）: 観測: c4d13d8bの.github/workflows/deploy-staging.yml:60-121とdeploy-production.yml:60-121はインラインNodeで通知元を選択する。source_repositoryとsource_shaは両方指定または両方省略し、通知元があればrelease.jsonのrepositoryから対象を推定する。通知元なしではtarget空またはbothで両対象、webまたはcontrol-planeで単独対象となる。
- 報告（未検証）: 観測: 5745daeaの.github/workflows/deploy-staging.yml:60-67とdeploy-production.yml:60-67は、node scripts/deployment/resolve-notified-target.ts deployment/<環境>/release.jsonを直接実行する。同TS:9-22は通知元と40桁SHAを必須とし、release.jsonのrepositoryから対象を選び、target hintが不一致なら拒否する。固定版のNode指定はpackage.json:6-8。
- 報告（未検証）: 観測: 5745daeaのpackage.json:11-22から、local:configure、local:https、local:web、check:decision-mapping、check:open-decisions、check:traceability、test:deployment:migrations、test:deployment:compatibilityはscripts/awop-opsを経由する。同ラッパー:5-7はtraceability系でリポジトリルートへ移動し、cargo run --quiet --を実行する。tools/awop-ops/src/main.rs:13-20が各Rust実装に振り分ける。
- 報告（未検証）: 観測: 5745daeaのtraceability系3コマンドはRustのtraceabilityモジュールへ分岐し、実装はtools/awop-ops/src/traceability/mod.rs:14-24などでファイルを直接読む。c4d13d8bのpackage.jsonにはこの3つのnpm入口はない。旧TS入口の実体は指定読込範囲外であり、実行経路を確認していない。
- 報告（未検証）: 観測: 5745daeaのtest:deployment:migrationsはRustのverify-migrations、test:deployment:compatibilityはverify-applicationへ移行したが、後者はRustだけで完結しない。tools/awop-ops/src/probe/compatibility.rs:153-182は以前のApplicationのTypeScriptテストをtscでコンパイルし、Nodeでimport aliasを書き換え、Nodeのtest runnerで実行する。tools/awop-ops/src/probe/mod.rs:132-140もNode子プロセスを定義する。
- 報告（未検証）: 観測: 両固定版のMakefile:104-111はmake devからlocal-config、dev-control-plane、dev-webへ分岐する。5745daeaではlocal-configとdev-webの入口はRustだが、dev-control-planeはnpm run devを呼び、tools/awop-ops/src/local/https.rs:132-146のlocal-webはNodeでNext.jsを起動する。したがってローカル起動全体はRustのみでは完結しない。
- 報告（未検証）: 観測: 5745daeaでもpackage.json:13のlocal:testはCargo testに続いてTSテストをコンパイル・実行し、package.json:20のtest:deploymentもtscとNodeを使う。.github/workflows/deployment-check.yml:39-45はdeployment検証、Cargo test、TS deployment testを実行する。
- 報告（未検証）: 観測: 5745daeaのstaging workflow:120-121はcontrol-planeをrust、webをnodeに分岐し、同workflow:432でRust側の処理を選ぶ。ただし通知選択やworkflow全体はNodeを使うため、Rust control-planeの選択をデプロイ全体のRust完結と同一視できない。production workflowの調査箇所ではNode runtimeの準備とbuildが残る。
- 報告（未検証）: 未解決: 両固定版の指定範囲についてload probe、load-probe、load_probe、load test、負荷を検索したが、該当入口は特定できなかった。別リポジトリまたは指定範囲外にある可能性は未検証。

## Follow-up

- load probeとc4d13d8bの旧traceability実行経路を確定するには、対象パスまたは追加の読込範囲を指定してほしい。
