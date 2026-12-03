# port-runner-credential-transitions 実行Summary

- Task: port-runner-credential-transitions
- Worker: slot-1
- Attempt: 151d7290-daeb-4d6a-9291-6ff2e914d197
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T02:01:42.512Z

## 実行結果

比較版 84ab9b8 / f25d5bc の通常の端末資格操作を、既存の実行結果と実装経路に照らして調査した。記録された公開操作では通常結果と多くの障害結果が一致する一方、Keychain補助プロセスの異常出力には差がある。実Keychain、外部認証サービス、および未比較の並行条件の同等性は確定できない。

## 変更Path

- なし

## 検証

- 既存の parity 記録、対象ソース、直接テストを読み取り: 新規試験は実行していない。既存記録では旧 lifecycle 5ファイル59ケースが成功し、うち41ケースから87公開操作と247境界呼出をRustと比較して一致。実Keychainと外部認証サービスは未使用。

## Findings

- 報告（未検証）: 対象の役割と接続: TS credential-contract.ts:174,208,299 は端末 binding・Keychain identity・資格値を定義・検証し、credential-validation.ts:75,221,239 は操作、ストア結果、期限などを検証する。credential-lifecycle.ts:66 は inspect・更新・再認証と停止を扱う。実サービスは src/runtime/remote-cancel-loop.ts:316 および src/runtime/remote-cancel-production-host.ts:1902 から生成する。直接テストは tests/unit/awop-05-03-credential-contract.test.ts と tests/unit/awop-05-03-credential-lifecycle/fixtures.ts:287 を経由する5試験ファイル。既存結果は前者7件、後者計59件成功。根拠: docs/migrations/rust/2026-11-30-parity/legacy-suite-results.tsv、source-symbol-uses.tsv。
- 報告（未検証）: 初回保存: TS src/runtime/main.ts:1306 → src/cancel/remote-cancel-http.ts:355,366,370、Rust crates/awop-runner/src/runtime/app.rs:122 → identity/pairing.rs:222,229。既存のアプリ登録21条件では保存順序、返却、保存失敗後の新規資格削除または旧資格復元が一致。HTTP応答、Keychain、サービス開始は試験用応答であり、初回登録時の実DBとKeychainの連動はこの結果だけでは未確認。根拠: docs/migrations/rust/2026-11-30-parity/runner-registration.md。
- 報告（未検証）: 読取: TS src/credentials/credential-lifecycle.ts:183,206 → credential-store.ts:16 → keychain-credential-store.ts:162、Rust identity/credential_rotation.rs:111,339,382 → identity/credential.rs:248。通常値は両版成功、未登録・拒否・利用不可の理由も一致。公開 inspect では一時的なアクセス拒否から回復後、両版が PAUSED から AVAILABLE に戻った。根拠: runner-keychain-adapter.tsv、runner-credential-replays.tsv。
- 報告（未検証）: 更新: TS credential-lifecycle.ts:800,857,959、Rust identity/credential_rotation.rs:133,154,256。既存の29回の公開 renew は状態・理由・更新要否・再認証要否が一致し、書込み失敗からの再試行や Finalize 応答喪失後の回復を含む。再認証では TS credential-lifecycle.ts:994,1103,1108、Rust identity/credential_reauthentication.rs:24,116,118 が更新または保存し、世代保存失敗時には以前の資格への書戻しを比較済み。根拠: runner-registration.md、runner-credential-replays.tsv。
- 報告（未検証）: 削除: TS keychain-credential-store.ts:199、Rust identity/credential.rs:245。両ストアの正常応答、未登録、アクセス拒否などの結果は一致。登録解除の既存比較では、通常解除時にサーバー側の端末資格を失効し、ローカル資格を削除した。204受信後のローカル削除失敗は受領証を保持し、再試行時のサーバー送信は0回だった。これは試験用Keychainアダプターと専用PostgreSQLを使った過去の結果で、実OSの削除は未確認。TS解除経路は src/runtime/runner-app-uninstall.ts と src/installation/installation-lifecycle.ts、Rustは crates/awop-runner/src/installation/uninstall.rs と revocation.rs。根拠: runner-registration.md、runner-registration-removal.tsv。
- 報告（未検証）: 一時停止: TS credential-lifecycle.ts:107,183 と credential-validation.ts:221、Rust identity/credential_rotation.rs:298,339 と identity/credential_lifecycle.rs:97。既存比較では期限切れは両版 PAUSED/CREDENTIAL_EXPIRED、失効・削除・権限喪失・世代不一致は PAUSED/CREDENTIAL_REVOKED。一時的な更新失敗は PAUSED/CREDENTIAL_UNAVAILABLE、再試行成功後 AVAILABLE。状態関数については24状態と336遷移が一致した。根拠: runner-credential-replays.tsv、runner-device-state.tsv。
- 報告（未検証）: 確認された差: 補助プロセスの成功JSONの任意値に不正UTF-8を含む場合、保存・更新・削除はTSが成功、Rustが CREDENTIAL_UNAVAILABLE。出力合計が16 KiBを超え、各ストリームは上限内の場合はTSが利用不可、Rustが成功する条件がある。213入力中19組が異なったが、異常応答の試験から通常の登録失敗は導けない。根拠: runner-keychain-adapter.md、runner-keychain-adapter.tsv。
- 報告（未検証）: 未確認: lifecycle 59ケース中39ケースは全インスタンス比較、2ケースは部分比較、18ケースは旧版のみ。同時要求の到着順、JSの動的値、他の業務操作入口を含む。公開操作の比較結果を全分岐や実OS・実サービスの同等性に拡張できない。根拠: runner-credential-test-scope.tsv、runner-registration.md。

## Follow-up

- なし
