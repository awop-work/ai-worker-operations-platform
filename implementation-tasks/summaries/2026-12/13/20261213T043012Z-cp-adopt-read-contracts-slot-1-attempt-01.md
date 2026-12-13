# cp-adopt-read-contracts 実行Summary

- Task: cp-adopt-read-contracts
- Worker: slot-1
- Attempt: eb90e3cb-5cc2-461b-90f6-39385daf585c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-13T04:30:12.933Z

## 実行結果

Workflowを527d0c230c346df7a04b1333b19d7686218ab77b、Control Planeの直接依存Protocolを9d71a276ff390bedae86751d459a465995466416に固定し、生成スナップショットとHTTP契約目録を更新しました。旧Protocolとの型不一致によりコンパイルが失敗し、HTTP契約テストは実行に至りませんでした。

## 変更Path

- .cargo/config.toml
- Cargo.lock
- Cargo.toml
- crates/awop-control-plane/Cargo.toml
- crates/awop-control-plane/contracts/operations.json
- vendor/workflow/awop-workflow/.cargo-checksum.json
- vendor/workflow/awop-workflow/src/request_approval.rs
- vendor/workflow/awop-workflow/src/request_contract/read.rs
- vendor/workflow/awop-workflow/src/request_contract/read_tests.rs

## 検証

- cargo check --workspace --all-targets --locked --offline: 失敗（終了コード101）。map_incremental_application.rsの65行目と326行目でE0308を確認。
- cargo test --workspace --locked --offline --test http_contract: 失敗（終了コード101）。同ファイル65行目のE0308によりテスト実行前に停止。
- git diff --check: 成功。空白の問題なし。
- cargo vendor --locked --offline --quiet snapshot: 一時コピーで生成成功。Workflowの生成物と反映先の再帰比較で差分なし。チェックサム120件と原本117ファイルが一致。
- cargo tree --locked --offline --workspace --depth 2 --prefix depth: 直接依存の新版Protocolと、Repository MapおよびWorkflowが参照する旧版Protocolの共存を確認。
- node --input-type=module-typescript: OpenAPI 17件のSHA-256が固定コミットの原本と一致。操作98件と認可情報は変更なし。既存ロック287件について指定変更以外の差分がないことを確認。

## Findings

- 報告（未検証）: crates/awop-control-plane/src/map_incremental_application.rsの65行目と326行目で、graph::prepareに渡すauthorized.draftの型が一致しません。Control Planeは新版Protocol、Repository Mapは旧版c0fc610e8af889464bf0ee57324ffeb65b0a00d8のRunnerMapChangeSetDraftMapChangeSetDraftを使用しています。
- 報告（未検証）: 指定範囲に従い、HTTP実装、既存業務ライブラリのProtocol固定版、他ライブラリのvendorと検査条件を変更していません。
- 報告（未検証）: 既存の詳細GET関連4ファイルは作業前後のSHA-256が一致しました。指定の一時Cargoキャッシュは後続作業用に維持しています。外部接続、ステージ、コミット、プッシュは行っていません。

## Follow-up

- Repository MapとControl PlaneのDraft型を整合させるため、依存版の更新または型境界の修正を別途承認し、修正後に指定のコンパイル検査とHTTP契約テストを再実行してください。
