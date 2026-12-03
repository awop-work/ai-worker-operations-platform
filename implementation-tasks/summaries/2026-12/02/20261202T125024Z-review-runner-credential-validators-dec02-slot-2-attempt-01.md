# review-runner-credential-validators-dec02 実行Summary

- Task: review-runner-credential-validators-dec02
- Worker: slot-2
- Attempt: 004b8bd9-c410-475f-9133-f424c7bc61c5
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T12:50:24.232Z

## 実行結果

旧 Runner 84ab9b8 と Rust f25d5bc の credential 契約を読み取り専用で比較した。通常の型付き経路には値・期限・理由・identity の対応がある一方、旧版の unknown を受ける独立 validator、アクセス方針検証、ログ投影には同じ公開関数が確認できなかった。実際の資格情報と Keychain は使用していない。

## 変更Path

- なし

## 検証

- git show 84ab9b8 / f25d5bc の対象ソース、既存 parity 資料を参照: 静的比較を実施。テストや製品の実行はしていない。現在の HEAD は固定比較対象と異なるため、結論は指定 commit の内容に限る。

## Findings

- 報告（未検証）: 【対応：値】旧 credential-contract.ts:299-323 の isDeviceCredential / parseDeviceCredential は、43文字の canonical base64url が32 bytesに復元されることを要求する。Rust crates/awop-runner/src/identity/credential.rs:81-107 の is_device_credential は ASCII 43文字と末尾16文字の制約で同じ canonical 32-byte 形式を表す。ただし旧版は unknown、Rust は &str を受け、非文字列は関数呼出し前の型境界で扱う。
- 報告（未検証）: 【対応：メタデータ】旧 credential-contract.ts:326-360 は正確な3 own keys、有限 Date、expiresAt = issuedAt + 30日を要求し Date を複製する。Rust identity/credential_lifecycle.rs:154-188 の CredentialMetadata::parse / parse_matching は文字列と i64 ミリ秒を受け、JavaScript Date の範囲と30日差を検査し、不正を Unavailable、一致しない値を Revoked にする。Rust の構造体には secret を含むため Debug 実装がない。旧版の prototype、accessor、symbol、余分な key、Date オブジェクトの検証と複製は同一の入力インターフェースではない。
- 報告（未検証）: 【既存の順序・境界比較】credential-validation.ts:239-280 と Rust credential_lifecycle.rs:191-209 は、now >= expiry で Expired、now < issued で Unavailable、pending の後者を Revoked、now >= expiry - 7日で更新要とする。既存 runner-credential-replays.tsv の境界ケースも選択された状態・理由・更新要否について一致を記録する。これは全ての型外入力の同等性を意味しない。
- 報告（未検証）: 【対応と差：identity】旧 credential-contract.ts:174-276 の server registration 検証と identity 作成は、Rust identity/credential.rs:24-64 の Binding::from_server_registration / identity に対応する。双方の service は awop.runner.device-credential.v1、account は runner:{runnerId}:origin:{canonicalOrigin} で、owner は identity に含まれるが account には含まれない。旧 parseKeychainItemIdentity は不一致を policy rejection として例外にする一方、Rust CredentialStore::execute は期待 identity との JSON 全体比較に失敗すると Unavailable を返す。通常の補助プロセス起動を伴う比較では不一致時に両版とも起動しなかったと runner-keychain-adapter.md に記録されている。
- 報告（未検証）: 【独立 validator と型】旧 credential-validation.ts:33-167 は実行時に Authority の5メソッド、Store の3メソッド、Date callback、status、store result、own property と accessor を検査する。Rust credential_rotation.rs:9-54 は Authority trait、AuthorityDecision、Option、Phase、Result を使い、これらの不正なオブジェクト形状を型で表現しない。rotation():626-636 は handle と phase の両欠落を None、両存在かつ安全な handle を Some、片欠落や衝突を Unavailable とする。旧版の property descriptor・例外を伴う動的入力の独立機能との完全一致は確認できない。
- 報告（未検証）: 【操作・方針】旧 credential-validation.ts:24-31,75-76 の保護操作 validator は TASK、RESULT、EVENT、ARTIFACT、GIT_OPERATION_REPORT、CLI_AVAILABILITY_REPORT の6値を受ける。Rust credential_rotation.rs の Operation は Abort / Finalize / Resolve という別の内部操作であり、同じ独立 validator ではない。旧 credential-contract.ts:27-36,278-296 の固定 Keychain access policy オブジェクトとその厳密な validator に相当する公開関数は、調査した Rust identity 経路では確認できなかった。これは通常の native 境界が無保護であるという結論ではない。
- 報告（未検証）: 【理由・投影】旧 credential-contract.ts:40-47,363-379 の6理由は Rust credential_lifecycle.rs:8-31 の Reason::code に対応し、一時的失敗は AccessDenied / Unavailable。旧 reasonForAuthorityStatus(CURRENT) は例外だが Rust AuthorityStatus::failure_reason(Current) は None。旧 createCredentialAvailability の AVAILABLE / PAUSED 投影に対し Rust は LifecycleState / LifecycleDecision を用い、出力形は同一ではない。
- 報告（未検証）: 【ログ】旧 credential-contract.ts:386-402 の redactCredentialLogAttributes は共通 redactLogAttributes の後、正規化した key に error、query、raw、stack を含む場合に拒否する。旧 src/security/log-redaction.ts:12-139 は敏感な key を [REDACTED] にし、予約フィールド、値型、件数、長さ、ローカルパスなどを扱う。調査した Rust credential identity 経路には、この任意の属性オブジェクトを受ける同名・同等の独立投影を確認できなかった。Rust の credential メタデータが Debug 非対応であることは、この投影全体の同等性を証明しない。
- 報告（未検証）: 【比較の限界】既存 runner-keychain-adapter.md は213組のローカル補助プロセス比較で、異常応答3組と stdout・stderr の合算上限に関する16組の差を記録する。通常応答と障害入力の一致を、全入力や実 Keychain の検証に拡張できない。

## Follow-up

- なし
