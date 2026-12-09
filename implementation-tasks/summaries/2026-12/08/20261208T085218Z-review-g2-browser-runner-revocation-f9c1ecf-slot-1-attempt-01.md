# review-g2-browser-runner-revocation-f9c1ecf 実行Summary

- Task: review-g2-browser-runner-revocation-f9c1ecf
- Worker: slot-1
- Attempt: 423da9ae-1018-4391-89eb-68afe423eb19
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T08:52:18.583Z

## 実行結果

旧Critical DBゲートを外す前に、Browser経由の解除と復元後の再認証についてRust必須CIの回帰試験を補う必要があります。固定コピーのHEADとtreeは指定値に一致しました。以下のパスは固定コピーからの相対パスです。

| 旧試験の条件・行 | Rust必須CIの対応・根拠 | 分類 |
|---|---|---|
| Browser解除の未認証、CSRF、他人・不存在Runnerを拒否し、状態を変更しない：`tests/integration/runner-registration-removal.test.ts:114` | `crates/awop-control-plane/tests/runner_session_http.rs:376` は他人と不正Originを拒否するが、未認証・不存在・拒否後の全状態不変を検証していない。 | 回帰試験不足 |
| Browser解除で複数ProjectのRunner、ACTIVE／PREPARED Credential、Session、両Bindingを失効し、他Runnerを維持。設定表示と旧Credentialも確認：同 `:114` | `runner_session_http.rs:321`–`:354` の状態検査はRunner自身のunregister後。Browser DELETEの成功 `:400` は対象が既に自己失効済みであり、Browser操作による全連携失効を検出できない。 | 回帰試験不足 |
| Browser解除の二重同時要求が両方成功：同 `:135` | `runner_session_http.rs:321` の二重要求は自己失効。Browser DELETEの同時実行はない。 | 回帰試験不足 |
| 解除途中の最終Binding更新失敗で全状態をrollback：同 `:162` | `runner_session_http.rs:590`–`:624` は同じ最終更新の失敗と状態復元を検査するが、入口は自己失効 `:510`。Browser経由の失敗は検出しない。 | 回帰試験不足 |
| Credential発行と解除の競合後、発行Credentialが使えず再発行できない：同 `:174` | `runner_session_http.rs:655` はCredential更新のfinalizeと自己失効の競合で、再認証による発行とBrowser解除の競合ではない。 | 回帰試験不足 |
| Session接続と解除の競合後に利用可能Sessionを残さない：同 `:196` | `runner_session_http.rs:630`–`:649` はSession接続と自己失効の競合。Browser解除との競合は未検証。 | 回帰試験不足 |
| Pairing再認証と解除の競合後、旧IDを復活させず、新規登録は別ID：同 `:213` | 自己失効の競合試験 `runner_session_http.rs:630`、`:655` はPairing再認証を通らない。対応するBrowser解除競合試験は確認できない。 | 回帰試験不足 |
| 世代変更後、同じRunner IDで再認証し新Credentialを発行、旧Credentialを失効・拒否：`tests/integration/awop-07-12-r6-runner-authentication.test.ts:148`–`:261` | `crates/awop-control-plane/tests/restore_database.rs:112`、`:171` は復元処理によるCredential失効を確認するが、再認証と新旧Credentialの利用可否をつなげていない。`src/runner_registration.rs:305`–`:342` に再認証処理はあるが、対象のRust必須CI試験は確認できない。 | 回帰試験不足 |
| 既存Runnerの再認証と解除の競合：旧解除試験 `:174`、`:213` | 旧fixtureは `:86` 以降でRunnerをAVAILABLEにし、`:181` で既存RunnerへのCredential発行を成功させる。一方 `crates/awop-control-plane/src/runner_registration.rs:361`–`:378` は再認証対象に `display_name='Local Runner'`、`status='PAUSED'`、`version=0` を要求するため、少なくとも旧fixtureのAVAILABLE Runnerは再認証できない。 | 確認された挙動差 |

候補ファイルは、Browser経由のDB試験追加に `crates/awop-control-plane/tests/runner_session_http.rs`、復元後再認証の試験追加に同ファイルまたは `tests/restore_database.rs`、確認された再認証条件の調査・修正に `crates/awop-control-plane/src/runner_registration.rs` です。要件 `requirements/05-local-runner.md:38`–`:48` は複数Project接続と削除時の利用停止を定めています。

RustのDB試験は `.github/workflows/ci.yml:309`–`:317`、`:345` で実行対象です。旧2ファイルは同 `:405`–`:416` のCritical DBゲートに残っています。今回、CI成功やマージ自体は外部照会しておらず、指定されたソース識別子との一致のみ確認しました。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: 固定コピーでHEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5を確認。
- 対象ファイルの読み取りとrg検索: 旧テスト6件とRustの対象HTTP・DB試験、CI指定、関連実装を静的に照合。指示に従いテスト、CI、DB接続は実行していない。

## Findings

- 報告（未検証）: Runner自身のunregister試験は共通失効処理の根拠にはなるが、Browser認証・認可を通る解除の成功、失敗、競合の代替にはならない。
- 報告（未検証）: 復元後の同一ID再認証と旧Credential拒否を一連で検出するRust必須CI試験が必要。
- 報告（未検証）: 現行Rustの再認証はRunnerの表示名、状態、versionを制限し、旧試験のAVAILABLE Runnerを拒否する。

## Follow-up

- なし
