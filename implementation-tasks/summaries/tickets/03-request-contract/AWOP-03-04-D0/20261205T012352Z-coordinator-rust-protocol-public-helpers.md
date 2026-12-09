# AWOP-03-04-D0 旧Protocol公開ヘルパーのRust移植

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `protocol`
- Updated At: 2026-12-05T01:23:52Z

## 実行結果

Task Contractの単体検証と範囲衝突照会を公開した。単体検証は、依頼受付の草案が使う検証処理を共有する。Envelope作成時の版省略、結果イベントの初期状態作成、操作IDとダイジェストによる再送照会にもRustの公開関数を用意した。

## 変更Path

- `crates/awop-protocol/src/rules/common.rs`
- `crates/awop-protocol/src/rules/runner/request_intake.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-protocol --lib --test conformance --no-run` でビルドした。共通ルールと依頼受付の単体9件、共有およびRunner・Browserの適合試験各1件が成功。
- 既存ビルドで `node --test --experimental-strip-types tests/shared-contracts.test.ts tests/operation-identity.test.ts tests/result-event-delivery.test.ts tests/task-contract-schema.test.ts` の30件が成功。今回追加したRustの正常・拒否・境界入力も、同じ入力を旧TSの対応関数に渡して照合した。
- Workerの検証で旧TS 30件、Rust単体38件と適合試験2件が成功。公開関数からの必須項目欠落とUTF-16上限ちょうどが報告時に未実行だったため、Coordinatorが同じ入力をRust単体とTSに追加で渡し、両方の結果を確認した。
- `rustfmt --check` と `git diff --check` が成功。

## Findings

- `protocol@11c5bc6` と `eaacd14` の該当4つのTSソースは内容が同一。版の省略とnull、イベントの期限、同じ操作IDでのダイジェスト変更、範囲の親子・別Repository、補助平面文字の長さを比較した。
- [Task Contract範囲契約](../../../../03-request-contract/tickets/AWOP-03-04-D0-task-contract-schema.md)と[共有APIの版契約](../../../../09-interface-and-artifacts/tickets/AWOP-09-01-C0-api-schema-version-error-contract.md)のローカル検証を記録した。

## Follow-up

- Runner・Control Planeの配布時のProtocol固定先は未更新。会話のシリアライズ順と単独UTF-16サロゲートは引き続き照合する。
