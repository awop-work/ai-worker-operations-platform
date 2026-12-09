# review-g2-protocol-frozen-comparator 実行Summary

- Task: review-g2-protocol-frozen-comparator
- Worker: slot-2
- Attempt: 98f4cc7e-3761-4b81-b1a5-1eff71e5fe46
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-07T01:54:10.363Z

## 実行結果

凍結旧TS比較器の入口と専用部分を特定した。撤去時は比較器に同居する現行TSのfixture・構造検証を残し、旧版の物理撤去はG1受入後に行う。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; 指定範囲の静的調査: HEADは eaacd145ee06f1aa9df8fdc32804e6f928b8a768。作業ツリーに進行中の変更あり。実装、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 【観察：旧SHAの入口】.github/workflows/ci.yml:13,59-64 は旧Protocol 11c5bc6ea5aac5b6b335536417daa01259e966be をfetch・archiveし、別ディレクトリでnpm installとbuildを行い、AWOP_BASELINE_PROTOCOL_DIRを設定する。同ファイルの契約検証は xtask/src/main.rs:58-65 を経由して package.json:69 の test:conformance を呼ぶ。CIのtools/contracts依存導入とcargo fetchは他の契約検証にも使うため、旧版準備部分と区別する。
- 報告（未検証）: 【観察：比較器専用と混在部分】tools/contracts/verify-typescript.mts:81-94,112-119 は旧版ディレクトリを必須とし、旧版と現行版の公開parserの結果・直列化を比較する。conformance/v1/compare-common.mts は指定されたpackageを解決し、common／operation identity fixtureを実行する。tools/contracts/tsconfig.check.json:14、package.json:69、xtask/src/main.rs:64、tools/contracts/README.md:12-18、conformance/v1/manifest.json:4-8 には入口または説明がある。manifestの旧SHAは履歴的出典でもあるため、実行依存の撤去と出典の扱いを分けて判断する。
- 報告（未検証）: 【提案：恒久fixture検証】conformance/v1 の common.jsonl、operation-identity.jsonl、runner.jsonl、browser.jsonl、browser-identity.jsonl、browser-work.jsonl と manifest.json を維持する。crates/awop-protocol/tests/conformance.rs:47-201 と crates/awop-protocol/src/rules 配下が共有fixtureを参照する。verify-typescript.mts:23-41,95-108 にはmanifestの網羅・件数・Browser分割整合と現行TS生成validatorの構造判定・入力非変更検査があり、同:57-75,114-119 の現行公開parserを期待値へ照合する機能も、旧版比較だけを撤去する際に保持する必要がある。commonの現行TS意味・直列化検証も compare-common.mts:30-62 にあるため、現行packageを対象として残す。
- 報告（未検証）: 【観察：Web向け意味検証】verify-typescript.mts:44-46 と crates/awop-protocol/tests/conformance.rs:127-134 は module:web/ と cp: の意味検証をconsumer所有として除外する。conformance/v1/manifest.json:157-203 はWebのparseTaskCommentsとparseImpactAnalysisResponseを含み、spec/rules/browser-work.md:12 はWeb側統合検証の所有を明記する。Protocol内のfixture・Schema検証だけではWeb実装の公開意味を確認できない。Web側の対応テストと実行結果は今回の読取範囲外で未確認。
- 報告（未検証）: 【観察：維持する生成・相互運用検証】tools/contracts/verify-generated.mts:8-30 はRust wireとTS generated bindingsを一時ディレクトリへ再生成し、ファイル一覧と内容を比較する。tools/contracts/contracts.mts と conformance/probe はSchema参照、生成物、TS／Rustの構造判定を検証する。crates/awop-protocol/tests/conformance.rs:202-240 と tools/contracts/project-removal-round-trip.mts は現行TSとRust間のBrowser wire往復であり、名前にcomparatorがあっても旧SHA比較器ではない。requirements/10-deployment-and-quality.md:91 はRustとTSに同じ契約を提供し公開APIと永続形式を維持する方針を示す。
- 報告（未検証）: 【提案：最小検証】G1受入後の変更に対して、旧版を用いない現行TS fixture・manifest・構造検証、cargo test -p awop-protocol --locked --offline、現行TS build後の project_removal_wire_round_trip、生成差分検証を実行する。これらを維持した cargo run -p xtask --locked --offline -- contracts verify --scope all を最終的な集約確認とし、npm test、npm pack --dry-run、git diff --check を最終snapshotで確認する。Webの意味検証は担当側で該当fixtureと公開APIの実行証拠を確認する。これらは提案であり、今回実行していない。
- 報告（未検証）: 【作業ツリー状態】観察した crates/awop-protocol/src/rules/common.rs、rules/browser/mod.rs、複数のrules/runnerファイル、tools/contracts/tsconfig.check.json、tools/contracts/generate-rust.mts などは未コミット変更を含む。上記の行番号と挙動は作業ツリーの観察であり、HEAD単独の内容と断定しない。Coordinatorは撤去実装前にこれらの所有者・差分と、関連するschemas／spec／生成Rustの進行中変更を確認すること。

## Follow-up

- G1受入の確認後に撤去を実施し、Web所有の意味検証について担当側の対応テストと結果を確認する。
