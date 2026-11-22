# test-audit-runner-batch-020 実行Summary

- Task: test-audit-runner-batch-020
- Worker: slot-2
- Attempt: 0cea2f6a-b8cd-4456-80fe-fbad503fe801
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:20:22.705Z

## 実行結果

静的調査の結果、対象は7宣言・通常7実行ケースで、主分類はA: 7、B: 0、C: 0、D: 0、E: 0、F: 0、U: 0。テスト本体内のループは追加ケースを登録しない。実行対象であることと、検出価値があることは別の判断であり、両者は重なり得る。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的調査のみ: 対象テスト、実装、型検査設定、CI workflow、関連要件・正式Ticketを閲覧。テスト・外部接続は実行していない。

## Findings

- 報告（未検証）: 根拠: specのimplementation-tasks/05-local-runner/tickets/AWOP-05-03-D0-keychain-item-contract.md:13-24、:42-50、:56-60はidentity、binding、credential形式、lifecycle、非開示を規定し、Data Protection Keychainへの変更を追補している。requirements/05-local-runner.md:46もRunner ID・Owner・Control Serverへのbindingを要求する。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:38 — A — 「Keychain identity is split by Runner ID and canonical Control Server Origin」。server bindingからservice、account、owner、originを構成し、再parseで一致、異なるRunner IDでaccountが変わることを検査する。D0:17-19の分離契約に対応。ただしservice・accountの期待値も定数から組み立てるため、定数自体が誤った文字列へ変わる故障はこのテストだけでは検出できず、異なるorigin間の分離も直接比較していない。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:61 — A — 「client context, Owner/Runner mixups, and non-canonical origins fail closed」。client request形状、path付きorigin、userinfo付きorigin、およびservice・account・ownerの改変を拒否する。bindingの認証・分離に関わる入力境界。内部ループはorigin改変2種とidentity改変3種で、各々独立testではなく最初の失敗で残りは実行されない。Runner IDの改変自体はこのケースで明示的に試していない。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:93 — A — 「only the approved same-user Data Protection Keychain policy is accepted」。承認済みpolicyを受理し、keychain種別、export許可と不完全なicloud policyの拒否を検査。D0:20、:56-60に対応するpolicy入力境界であり、実Keychainのアクセス制御を検証するものではない。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:107 — A — 「Device Credential is exactly 32 random bytes in unpadded Base64URL」。正常値の長さ・受理、paddingと非canonical末尾の拒否、無効値に対する安全なエラーを検査。D0:21の形式契約に対応。ただし固定byte列を使うため、乱数生成や実際のentropyは検証しない。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:122 — A — 「expiry, renewal, and revocation policy is fixed without implementing lifecycle side effects」。30日TTL、7日更新窓、更新・旧credential失効順序と5再認証triggerのpolicy値、および正確な期限を持つmetadataの受理と1ms短い期限の拒否を検査。D0:22の公開契約に対応するが、実際のrotation・revokeの副作用は検証しない。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:149 — A — 「external credential results expose only stable reason codes」。AVAILABLE、各reasonのPAUSED、未知値の拒否、credential・local pathのredaction、安全な通常属性、queryフィールドの拒否をまとめて検査。D0:24、:34-36の非開示・結果契約に対応。ループはsrc/credentials/credential-contract.ts:40-47の6値: CREDENTIAL_EXPIRED、CREDENTIAL_REVOKED、CREDENTIAL_NOT_FOUND、CREDENTIAL_ACCESS_DENIED、CREDENTIAL_POLICY_REJECTED、CREDENTIAL_UNAVAILABLEを使うが、独立test登録ではない。許可集合が実装定数から消えた場合、その欠落自体はこのループで検出できない。
- 報告（未検証）: tests/unit/awop-05-03-credential-contract.test.ts:183 — A — 「structured log redaction fails closed on unsafe fields and throwing accessors」。tokenとpathの秘匿、payloadと制御文字の拒否、例外を投げるgetter・proxyの安全な一般エラーへの変換を検査。src/security/log-redaction.ts:70-85、:131-139のログ境界に対応し、異常オブジェクト由来の秘密をエラーへ漏らさない。
- 報告（未検証）: CI到達性: tsconfig.test.json:7はtests/**/*.tsをコンパイル対象とし、package.json:21-22のunit globは対象のコンパイル後ファイルに一致する。.github/workflows/ci.yml:3-7、:72-76はPRおよびmainへのpushでcompile後にunit suiteを起動する。先行stepが成功し利用可能なself-hosted runnerがある場合の静的な到達性であり、実際のCI成功や実行履歴は未確認。対象の7宣言にskipや条件付き登録はない。
- 報告（未検証）: 7宣言のうち登録時ループ・データ駆動登録は0、通常ランタイムケースは7。内部assertionのループは2箇所で、入力は上記の2+3件と6件。実装定数から導く6件は将来変化し得る。
- 報告（未検証）: BまたはEとするための同一入力境界・観測結果・故障を検出する代替テストは確認できなかった。Dの根拠となる到達不能条件は見つからず、実行状況未確認と検出価値の評価は区別した。Fについても互換性や動的参照を網羅的に証明しておらず、不要と判断しない。
- 報告（未検証）: 開始時に提供されたGit状態の先頭コミットはceec19cで指定baselineと短縮接頭辞が一致するが、完全なHEADや現在の差分は独立確認していない。後続変更の証拠は提示コンテキストにはない。

## Follow-up

- なし
