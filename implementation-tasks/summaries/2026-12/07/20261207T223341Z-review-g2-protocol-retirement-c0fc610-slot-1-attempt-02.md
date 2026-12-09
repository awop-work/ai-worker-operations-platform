# review-g2-protocol-retirement-c0fc610 実行Summary

- Task: review-g2-protocol-retirement-c0fc610
- Worker: slot-1
- Attempt: f61e300d-686a-4dcc-8a23-9e9f7388a4ff
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-07T22:33:41.267Z

## 実行結果

Protocol c0fc610 の Git tree を読み取り、固定旧 TypeScript 比較器の入口、比較対象、将来の撤去候補と維持すべき検証経路を特定した。G1・G2 の受入状態は判定していない。ファイル変更、検証の再実行、ネットワーク接続は行っていない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree: 指定範囲の Protocol c0fc610 と spec の feature-inventory を読み取り専用で確認。テストは指示に従い実行していない。

## Findings

- 報告（未検証）: 【観察】調査対象の実配布版は c0fc610 だが、その中で比較対象として固定されている旧 Protocol は 11c5bc6ea5aac5b6b335536417daa01259e966be。両者を区別する必要がある。spec の docs/migrations/rust/feature-inventory.md は、調査時の移植基準として CP・Runner・Web が 11c5bc6 を指定していたと記録している。現在の各製品の依存状態は調査範囲外。
- 報告（未検証）: 【観察】.github/workflows/ci.yml は AWOP_BASELINE_PROTOCOL_COMMIT を固定し、旧版を fetch・archive して独立した npm install/build を行い、AWOP_BASELINE_PROTOCOL_DIR を設定する。CI の contracts verify --scope all は xtask/src/main.rs から npm run test:conformance、さらに tools/contracts/verify-typescript.mts に至る。同スクリプトは環境変数または位置引数から旧版を読み、旧版と現行版を別プロセスで評価する。tools/contracts/README.md と conformance/v1/manifest.json にも同じ利用入口が記載されている。
- 報告（未検証）: 【観察】旧版依存の共通比較は conformance/v1/compare-common.mts が operation-identity.jsonl 4件と common.jsonl 31件を、それぞれ旧版・現行版に対して期待結果と照合する。対象は digest と JSON/UTF-8、Operation identity、Envelope・ID、Internal API、result-event delivery、worktree identity。compare-common は対象 package の legacy を含む exports を解決し、解決先が指定 archive 内にあることも確認する。
- 報告（未検証）: 【観察】verify-typescript.mts は runner.jsonl 25件と browser.jsonl 22件のうち、CP 所有1件と Web 所有5件を除く41件について旧版と現行版の parse 結果・公開エラー・JSON 表現を比較し、さらに旧版の結果を fixture と照合する。対象は Runner の graph、initial analysis、planned impact、checkpoint、workflow、session・credential transport と、Browser の project removal・repository scope。アプリ所有6件は旧版 semantic 比較から除外され、consumer 側の検証対象として記録される。
- 報告（未検証）: 【観察】browser-identity.jsonl 11件と browser-work.jsonl 11件は browser.jsonl の分割であり、verify-typescript.mts が順序を含め連結一致と manifest 登録・件数・contract ID を検査する。Rust の crates/awop-protocol/tests/conformance.rs は分割ファイルではなく common、operation-identity、runner、browser の4本を直接使い、共通35件、Runner/Browser semantic 41件、構造判定25件を検査する。fixture は旧版だけの資産ではない。
- 報告（未検証）: 【提案】G2 受入後の撤去候補は、CI の旧 commit 固定・fetch/archive・旧 npm install/build・環境変数設定、verify-typescript.mts の baseline 解決と旧版 subprocess・旧現行間比較、および README と manifest の旧版実行手順・比較説明。compare-common.mts は旧版と現行版の両方に使われるため、現行版の35件の fixture 照合と package export 解決を別の現行検査へ引き継ぐ場合に限り、全体を削除候補にできる。単にファイルや test:conformance を削除すると現行検証も失う。
- 報告（未検証）: 【提案】共通 fixture を維持する撤去条件は、現行 TypeScript が35件の共通ケースと41件の共有 semantic ケースを期待値・公開エラー・必要な直列化に対して引き続き検証し、25件の構造判定、manifest と Browser 分割の整合、Rust の同じ fixture による検査、アプリ所有6件の consumer 所有関係を維持すること。旧版と現行版の直接比較を失うことは明示する。G1・G2 受入前は旧比較器と旧ソースを保持する。
- 報告（未検証）: 【観察】Schema 生成と適合検査は旧版撤去対象とは別。tools/contracts/verify-generated.mts は Schema 由来の Rust wire と TypeScript generated のファイル一覧・バイト差分を確認する。tools/contracts/contracts.mts は catalog・参照の検査、probe 生成物の再現性、8件の TypeScript/Rust 構造判定を確認する。xtask/src/main.rs はこれらに加え Rust テスト、TypeScript 型検査、conformance、project removal の両言語 wire round trip を実行する。
- 報告（未検証）: 【観察・限界】package.json の exports にはルート、common、browser-api、runner-api、wire、contract-revision.json と legacy 個別入口がある。npm test は build、型テスト、通常の TypeScript テストを実行し、npm pack --dry-run は CI の別工程。compare-common が解決するのは contracts、internal-api-contract、operation-identity、runner-api の入口であり、全公開入口・シンボルの専用網羅検査は指定範囲で確認できない。spec の12入口は旧版の記録であり、c0fc610 の wire と contract-revision.json を含む現行 exports の全体検査の証拠にはならない。

## Follow-up

- なし
