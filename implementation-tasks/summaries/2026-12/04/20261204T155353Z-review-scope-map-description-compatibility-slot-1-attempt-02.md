# review-scope-map-description-compatibility 実行Summary

- Task: review-scope-map-description-compatibility
- Worker: slot-1
- Attempt: 4488669f-13b3-496a-b3a3-6c2b3e215236
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-04T15:53:53.448Z

## 実行結果

旧契約と現行TypeScriptは説明文中のgithub_pat_を拒否する一方、現行Rustは正規表現を呼び出す前の判定からこの接頭辞が漏れており受理する。確認した他の代表条件は既に一致している。

## 変更Path

- なし

## 検証

- git show 0f7bd4b:common/repository-scope-assessment.ts、現行TypeScript・Rust・Schema・呼出元の読み取り: 実装と静的な受理条件を比較した。タスクの制約に従いテストは起動していない。

## Findings

- 報告（未検証）: 【観測・残存差】有効なScope Map nodeのdescriptionを「github_pat_example」とすると、旧版0f7bd4bおよび現行のprotocol/common/repository-scope-assessment.ts:60はcredentialパターンにより拒否する。protocol/crates/awop-protocol/src/rules/browser/mod.rs:425は同じ正規表現を持つが、その実行条件の接頭辞一覧に「github_pat_」がないため、他の禁止パターンを含まないこの入力を受理する。protocol/tests/repository-scope-assessment.test.ts:226にはTypeScript側の拒否例が既にある。
- 報告（未検証）: 【観測・一致済み】descriptionがnull、通常の非空文字列、内部のタブ・改行・復帰文字である場合は両実装とも許容する。空文字、前後のJavaScript空白、2048 UTF-16コード単位超、許可対象外の制御文字、代表的な絶対パス、およびghp_・PRIVATE KEY・所定形式のAKIA／sk-のcredentialパターンは両実装とも拒否する。RustはJavaScript相当の空白集合、UTF-16長、旧正規表現を既に使用している。根拠はprotocol/common/repository-scope-assessment.ts:60とprotocol/crates/awop-protocol/src/rules/browser/mod.rs:425、:622。これらを未対応として重複修正する必要はない。
- 報告（未検証）: 【観測・公開経路】control-plane/crates/awop-control-plane/src/request_impact_snapshot.rs:23、:137、:251は保存済みresponsibilityをdescriptionとして構築し、RustのScope Map parserを呼ぶ。control-plane/crates/awop-control-plane/src/request_impact_read.rs:175はこのsnapshotをRequest impactの読み取りに使用する。この生成経路は独自のsensitive検査でgithub_pat_をnullにするため、指摘した差が同経路でそのまま露出するとは限らない。一方、protocol/crates/awop-protocol/src/rules/runner/request_intake.rs:358のversion 3受領処理は公開parserを直接使用するため、生成側フィルタだけでは契約差を解消できない。TypeScript側の対応経路はcontrol-plane/src/control-server/request/request-intake-repository-maps.ts:89、:129。
- 報告（未検証）: 【観測・維持条件】spec/requirements/08-maps.md:64は必要なMapとコード断片に範囲を絞ること、:78はRunnerの絶対PathをControl Serverへ送らないことを定める。protocol/schemas/browser/map.schema.json:12、:206はdescriptionをnullまたは共通Textとして定義し、protocol/schemas/runner/conversation.schema.json:3052も同じRepositoryScopeMapsを参照する。修正時は共通Schemaの形と既存の秘密情報・パス拒否を維持する必要がある。
- 報告（未検証）: 【提案・検証入口】protocol/crates/awop-protocol/src/rules/browser/mod.rs:445の高速判定に「github_pat_」を加えるか、正規表現の実行条件を同等に修正する。共通txtを使う他フィールドにも影響するため、Scope Map descriptionの直接parserとRunner Request Intake v3の両入口に、拒否例と通常文字列の受理例を追加する。protocol/conformance/v1/browser-work.jsonlの共有fixtureとprotocol/tests/repository-scope-assessment.test.ts:226を回帰検証の入口にできる。
- 報告（未検証）: 【未解決】これはソースからの静的比較であり、テスト実行による確認はしていない。また、指定範囲外のRunner実装や実際の保存データは調べていない。

## Follow-up

- なし
