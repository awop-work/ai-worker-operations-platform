# R2-W00-wave-review 実行Summary

- Task: R2-W00-wave-review
- Worker: slot-1
- Attempt: 3dbeac13-c224-4da2-9cd2-d4e00de677c5
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T08:03:43.249Z

## 実行結果

R2-W00の12件を読み取り専用で構造レビューしました。旧登録の重複判定、Markdownの絶対パス、一括解析の結果照会、結合確認表に修正が必要です。これらを解消するまでWaveの完了判定は保留を推奨します。

## 変更Path

- なし

## 検証

- git rev-parse --short HEAD、git diff HEAD、git ls-files -o --exclude-standard（指定範囲）: spec a8fa84cd、protocol d069a96、project-access 4c89fd2、runner 76fbcedを基準に差分と新規ファイルを確認しました。
- 正式チケット、要件、設計、公開型、実行時検査、利用側、適合例の静的照合: 12件のACを照合しました。実行順一覧は137件、DONEは12件で、各Waveの件数と結合確認先のIDは一致しています。
- ビルド、テスト、実サーバー・実機検証: 依頼の制約に従い未実施です。チケットに記載された過去の試験結果は再実行していません。

## Findings

- 報告（未検証）: 【修正必須・高】AWOP-17-02-C2。awop-project-access/src/github_identity.rs:41-52 は旧登録のポートを文字列の完全一致で判定しています。awop-control-plane/crates/awop-control-plane/src/browser_project_create.rs:156-172 は数値として検査したポートを元の文字列表現で保存できるため、数値IDのない有効な旧登録が `0443/owner/repo` の場合、src/repositories.rs:42-45 で同一候補から漏れます。正式チケット36・45行の重複保留条件を満たしません。旧キーのポートを数値化して照合し、既存の src/authorization.rs:432-496 に先頭ゼロ付きの例を加えることを推奨します。
- 報告（未検証）: 【修正必須・高】AWOP-17-04-C1。awop-protocol/schemas/browser/request.schema.json:12-26 の絶対パス検査は直前の文字を限定しており、例えば `参照先は“[local path omitted]` は引用符の直後にある一般的なMacの絶対パスを拒否できません。schemas/runner/request-intake.schema.json:26 でも同じ定義を使い、Web・CLI双方の訂正とプレビューに影響します。正式チケット37行の非伝送条件に対し、入力元での除去と共有検査の対象を揃え、conformance/v1/markdown-candidates.json に両入口の拒否例を追加する必要があります。
- 報告（未検証）: 【修正必須・高】AWOP-17-15-C1と01-C1の契約接続。awop-protocol/openapi/browser-map.yaml:811-836,874-881,896-912 は一括解析の結果不明を返しますが、要求は schemas/browser/map.schema.json:2429-2435 のProject IDとリポジトリ一覧だけで、照会には成功応答で初めて得られるbatchIdが必要です。共通の schemas/common/result-event.schema.json:222-239 もTaskを前提とした照合値で、バッチの対象表現と操作の照会方法が定義されていません。予約確定直後に応答を失うと元の予約を特定できず、requirements/09-interface-and-artifacts.md:324 の照合後の再送判断ができません。操作IDまたは同等の照合手段と、それを使う照会契約を確定してください。
- 報告（未検証）: 【修正必須・中】spec/implementation-tasks/EXECUTION_ORDER.md:76 の結合確認は依頼保存の二重防止を扱っていますが、implementation-tasks/17-phase-2/tickets/AWOP-17-01.md:39-44 と requirements/12-acceptance-scenarios.md:506 が要求するのは、受領確定後の応答喪失でも割当と実行を増やさないことです。実際の変更先も awop-protocol/openapi/browser-task.yaml:37-39,77-79 と openapi/runner-task.yaml:212-225,257-259 です。結合確認表にWeb・Runnerの受領、保存済み実行の特定、再送抑止を明記する必要があります。
- 報告（未検証）: 【参考・依存構造】awop-protocol/browser-api/baseline-analysis.ts:7 がRunnerのグラフ検査を参照し、runner-api/request-intake-contract.ts:4,18 がBrowserの候補検査を参照します。Rustも rules/browser/baseline_analysis.rs:1 と rules/runner/request_intake.rs:2-15 に同方向の依存があります。共有判定の再利用には根拠がありますが、境界単位では双方向依存です。現時点で個別モジュールの循環初期化や実害は確認できません。共通判定の変更時に両入口の適合例を維持してください。
- 報告（未検証）: 【確認済み】登録名の所有者別判定、旧IDだけを対象とする失効、バックアップ通知の権限別応答は、それぞれ awop-project-access/src/bindings/registration.rs:41-85、src/bindings/repository.rs:434-464、awop-protocol/crates/awop-protocol/src/rules/browser/mod.rs:13-24 と関連試験で責務を確認しました。実行権限の自動継承や新たな外部依存、不要な機能フラグは確認されませんでした。
- 報告（未検証）: 【後続確認】Macの事前検証は awop-runner/docs/dev/runner-distribution.md:48-186 と crates/awop-runner/src/installation/install.rs:108-146,282-357 の端末確認に依存します。通常起動時の端末継承と正式署名済みDMGの実機確認は未実施です。コンテナ隔離、専門性、改善提案、配布保護の設計は確定事項と実施前の条件が区別されています。実サーバー接続、依存版の固定更新、DB移行、正式配布は今回の判定対象外です。

## Follow-up

- 旧登録の既定ポート表現とMarkdownの絶対パスについて、既存の判定処理と共有拒否例を修正する。
- 一括解析の保存結果不明時に元の予約を特定できる公開契約を決め、Rust・TypeScriptの適合例を揃える。
- 結合確認表の保存結果確認をAC-37のTask受領経路に合わせる。
