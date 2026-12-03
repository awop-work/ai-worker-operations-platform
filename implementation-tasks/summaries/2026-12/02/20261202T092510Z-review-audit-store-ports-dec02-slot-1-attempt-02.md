# review-audit-store-ports-dec02 実行Summary

- Task: review-audit-store-ports-dec02
- Worker: slot-1
- Attempt: 50cd4483-e1ae-4eb4-80a2-58996735daa2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T09:25:10.801Z

## 実行結果

固定版の監査読取りと追記の主要経路、および指定された比較結果を確認した。既知の製品差は確認できたが、旧版の全製品呼出元からRust側の保存効果までの照合は完了していないため、残る移植漏れの有無は確定できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 指定された両commitを確認。読み取り専用調査であり、新たなテストは実行していない。

## Findings

- 報告（未検証）: 既存比較で確認済み: audit-read-filters.tsvでは、空のsafeMetadataが旧版では省略、Rustでは空オブジェクトとして返る。2020-02-30の日時は旧版が受理しRustが400、fromのミリ秒未満の一部入力では旧版4件、Rust 2件となる。対象例の認可、フィルタ、件数、順序も同資料に記録されている。
- 報告（未検証）: 既存比較で確認済み: contract-reapproval-audit.tsvでは複数項目変更時のchangedFieldCountが異なる例がある。project-membership-parity.tsvの記録済み条件では、Role変更等の応答・比較保存状態・監査行数が一致している。これらは資料の条件に限る。
- 報告（未検証）: 原典による対応: 旧 src/control-server/persistence/audit-event-store.ts:310 はappend、appendInvite、appendProviderPermission、search、searchPage、readを公開する。旧 audit/audit-event-query.ts:765 は可視性を適用しながらページを追加読取りする。Rust crates/awop-control-plane/src/browser_audit.rs:126、185、322、349 はProject認可、SQLでの可視性制限、フィルタ付き一覧と詳細を実装する。内部searchPage自体の公開互換性ではなく、HTTP経路の対応として判断した。
- 報告（未検証）: 原典による対応と未確認条件: 旧 audit/audit-event-contract.ts:965 は追記時に分類とイベント種別の組合せを検査し、旧 audit/audit-event-query.ts:509 は保存済み行を同じ検査に通す。Rust browser_audit.rs:274 はID、digest、generation、Project subject、メタデータ等を検査するが、同箇所には旧版のINVITE・REPOSITORY等の種別組合せ検査が見当たらない。不正な組合せが配布版DBに存在または製品経路から保存可能か、DB制約を含め未確認のため、公開上の新規差とは確定していない。
- 報告（未検証）: 原典による追記経路: 旧 audit-event-store.ts:178、233、350 はProject行をロックしてsequenceを採番し、入力検査後にtransaction内で保存する。Rust側は単一の共通append portではなく、browser_role_mutations.rs:234、request_contract_reapproval_audit.rs:37、git_operation_reports.rs:88などの個別SQLで追記する。各呼出元のロック、競合、ロールバック、種別別検査の同等性は未完了。
- 報告（未検証）: 旧 audit-context.ts:281、293、300 は共通・event・record文脈の検査を公開する。製品内ではevent文脈がmembership-repository.ts:396、project-repository.ts:375等で利用される。record文脈の直接呼出しは調査したsrc/control-server内の検索では確認できなかった。Rustの各入力境界との網羅的な対応は未確認。

## Follow-up

- 旧版の全append製品呼出元を機能ごとに整理し、Rustの対応するHTTPまたはRunner入口からtransactionとDB保存まで照合する。
- 分類不整合の保存済み行について、配布版のDB制約と到達可能な製品書込み経路を確認し、必要なら一覧・詳細での応答差を専用テストで確定する。
- 各Rust追記経路のProject単位の採番ロック、競合時の再試行、業務更新と監査保存の原子性を確認する。
