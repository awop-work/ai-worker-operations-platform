# review-g2-protocol-retirement-c0fc610 実行Summary

- Task: review-g2-protocol-retirement-c0fc610
- Worker: slot-1
- Attempt: dd984293-f825-40c7-b0c3-ce85fa9b445e
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-07T16:24:18.571Z

## 実行結果

Protocol の調査対象は c0fc610 だが、その CI が構築する旧 TypeScript 比較器の固定先は 11c5bc6 である。削除候補は旧版の取得・ビルド・呼び出しと旧版との直接比較に限られ、共通 fixture、現行 TypeScript／Rust の適合検査、生成差分検査、公開 exports は維持が必要。指定範囲外の比較器本体と呼び出し元は未確認のため、削除範囲の確定には追加調査が必要。

## 変更Path

- なし

## 検証

- git show / git grep c0fc610（指定された Protocol の読取範囲）: 固定 tree の CI、検証コード、manifest、package 設定、Rust 適合検査を読取。作業ツリーの変更や検証の再実行はしていない。
- git show HEAD:docs/migrations/rust/feature-inventory.md（spec）: 提供された spec の HEAD を読取。Protocol 固定版 11c5bc6 と当時の公開入口の記述を確認したが、spec の固定 revision は指定されていない。

## Findings

- 報告（未検証）: 【観測】.github/workflows/ci.yml:13,59-64 は 11c5bc6 を fetch・archive し、独立ディレクトリで npm ci と build を行い、AWOP_BASELINE_PROTOCOL_DIR を設定する。tools/contracts/README.md:12-16 と conformance/v1/manifest.json:3-8 にも同固定版と実行入口がある。package.json:69 の test:conformance も verify-typescript.mts を直接起動する。
- 報告（未検証）: 【観測】tools/contracts/verify-typescript.mts:80-104 は環境変数または引数から旧版を必須とし、旧版と現行版それぞれに conformance/v1/compare-common.mts を呼び、別プロセスで common、runner-api、browser-api の parser を評価する。同ファイル:123-130 は Runner／Browser の Protocol 所有ケースについて旧版と現行版の値・公開エラー・JSON 表現を比較し、旧版の結果と fixture の期待値も比較する。
- 報告（未検証）: 【観測】conformance/v1/manifest.json:103-206 の fixture は operation-identity 4件、common 31件、runner 25件、browser 22件、browser-identity 11件、browser-work 11件。後者2つは browser の分割であり重複計上しない。旧版比較には common 比較器と、runner／browser 計47件から application-owned 6件を除く41件が関係する。common 側は digest・identity・envelope・内部 API・配送・worktree identity、Runner／Browser 側は manifest の contractIds に列挙された parser が対象。個別 case ID と common 比較器の具体的な検査は指定読取範囲に含まれず確定できない。
- 報告（未検証）: 【観測】crates/awop-protocol/tests/conformance.rs:9-12,47-50,106-133,201 は common、operation-identity、runner、browser を直接利用し、Runner／Browser で構造25件、Protocol 所有の意味検査41件、application-owned 6件を区別する。同:204-236 の Browser wire round trip は現行 TypeScript と Rust の相互検査であり旧版比較とは別。verify-typescript.mts:23-42,99-121 は manifest と Browser 分割の整合、および現行生成 validator の構造判定と入力非変更を検査する。
- 報告（未検証）: 【提案】G2 受入と旧版互換比較の廃止が確認された後、CI の固定版環境変数と fetch／archive／旧版 npm ci・build・環境変数設定、verify-typescript.mts の旧版解決・旧版プロセス起動・previous 対 next 比較、README と manifest の現行運用を示す旧比較入口を削除または更新する候補とする。現行結果を fixture の expectedValue／expectedError と直接比較し、JSON 表現や common の検査も必要な範囲で維持できることが条件。比較器全体や fixture を一括削除する根拠はない。
- 報告（未検証）: 【観測と区別】tools/contracts/verify-generated.mts は Schema 由来の Rust／TypeScript 生成物を再生成し、ファイル一覧と内容を比較する。tools/contracts/contracts.mts は catalog／参照の検査と probe の生成差分、8入力の TS／Rust 構造判定を扱う。これらは固定旧版の比較とは別で維持対象。package.json:10-60 の公開 exports と spec の feature-inventory.md の公開入口一覧も削除対象ではない。ただし実際の exports 専用検査の所在・網羅性は指定範囲からは確定できない。
- 報告（未検証）: 【未解決】G2 の実際の受入状態、compare-common.mts のケース単位の内容、xtask から各検査への呼び出し、公開 exports を検査する具体的なテスト、および現行 fixture の全利用先は提示された範囲だけでは確認できない。G1 受入前の削除や製品変更は行っていない。

## Follow-up

- 削除範囲を確定するには、c0fc610 の conformance/v1/compare-common.mts と対象 JSONL、xtask の contracts verify 実装、公開 exports のテストを読取範囲へ追加し、G2 受入の根拠を提示する。
