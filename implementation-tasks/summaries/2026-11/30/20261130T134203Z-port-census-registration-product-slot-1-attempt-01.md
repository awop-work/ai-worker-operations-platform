# port-census-registration-product 実行Summary

- Task: port-census-registration-product
- Worker: slot-1
- Attempt: 81debf24-50af-4d9b-978d-6697b0833b3d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T13:42:03.573Z

## 実行結果

登録正常応答の受信経路を両固定版で確認した。Protocol側のパーサー実装は指定されたread_scope外のため、JSON Schema通過後の日時順序・canonical originの具体条件と、任意の失効済み応答の最終判定は確定できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両コミットがローカルに存在することを確認した。固定版のソースをgit showとgit grepで読み取った。

## Findings

- 報告（未検証）: 観察: 旧Runnerの登録経路は、正常HTTP応答のJSONをparseRunnerRegistrationCredentialEnvelopeに渡し、続けて応答のcontrolServerOriginと検証済みrequest.serverUrlを文字列比較する。不一致なら失敗する。登録はこのregisterAtを呼ぶ（84ab9b8:src/cancel/remote-cancel-http.ts:308-326、414-415）。
- 報告（未検証）: 観察: 旧Runnerはその後、登録状態の作成時にparseCanonicalControlServerOriginを呼ぶ（84ab9b8:src/credentials/runner-registration-state.ts:98-105）。登録応答の受信関数自体には、現在時刻とissuedAt・expiresAtを比較する処理はない（84ab9b8:src/cancel/remote-cancel-http.ts:318-398）。ただし、呼び出したProtocolパーサー内の判定は未確認である。
- 報告（未検証）: 観察: Rustの登録経路は応答JSONにRegistrationCredential::newを適用後、credential・issuedAt・expiresAtを使ってinspect/CURRENT形式の応答を構成し、parse_runner_credential_authority_responseを実際に呼ぶ。その後controlServerOriginとrequest.serverUrlを比較する（f25d5bc:crates/awop-runner/src/identity/pairing.rs:177-200）。
- 報告（未検証）: 観察: Rustは続けてRegistrationState::createを呼び、その中でparse_canonical_control_server_originを呼ぶ（f25d5bc:crates/awop-runner/src/identity/pairing.rs:200-202、crates/awop-runner/src/identity/registration.rs:41-64）。登録受信関数自体には現在時刻との比較はないが、呼び出したProtocolパーサー内の判定は未確認である。
- 報告（未検証）: 観察: Rustには別途、CredentialMetadata::parseでexpiresAt = issuedAt + CREDENTIAL_TTL_MSを要求し、failure_reasonでnow >= expiresAtをExpiredとする処理がある（f25d5bc:crates/awop-runner/src/identity/credential_lifecycle.rs:161-169、191-198）。登録受信経路でこの処理が呼ばれることは確認できず、その経路の判定として扱えない。

## Follow-up

- 固定版のProtocol実装とSchemaを調査できるよう、該当するローカルファイルをread_scopeに追加する必要がある。旧署名版のパーサーからの呼び出し関係、Schema通過後の具体条件、失効済み応答の可否はその確認後に確定できる。
