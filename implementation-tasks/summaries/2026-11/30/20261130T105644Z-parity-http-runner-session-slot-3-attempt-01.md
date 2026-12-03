# parity-http-runner-session 実行Summary

- Task: parity-http-runner-session
- Worker: slot-3
- Attempt: e0132fde-0b3d-402e-80bf-55d48ed76940
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:56:44.900Z

## 実行結果

81a55d6 の対象9操作を静的に比較した。対象ファイルは現在の HEAD と同一。各操作の主な効果と確認範囲を findings に示す。

## 変更Path

- なし

## 検証

- git cat-file -t 81a55d6; git diff --name-only 81a55d6 HEAD -- src crates/awop-control-plane/src: 対象コミットを確認。対象操作のファイルに HEAD との差分なし。静的調査のみで、実行・接続・テストは行っていない。

## Findings

- 報告（未検証）: issueRunnerPairingCode: TS は pairing_codes にコードを発行し、Rust も PENDING 行を挿入して pairingCode・expiresAt・serverUrl を 201 で返す。Rust は保存時にブラウザーセッションと現在の restore generation を再確認する。根拠: src/app/api/runner/v1/pairing-codes/route.ts、src/control-server/persistence/pairing-code-store.ts、crates/awop-control-plane/src/runner_registration.rs。
- 報告（未検証）: issueRunnerReauthenticationCode: 両者とも所有 Runner に紐づく pairing_codes 行を発行し、pairingCode・runnerId を 201 で返す。所有者不一致は両実装の永続化経路で失敗し 503 となる。根拠: src/app/api/runner/v1/reauthentication-codes/route.ts、src/control-server/pairing-exchange.ts、src/control-server/persistence/pairing-code-store.ts、crates/awop-control-plane/src/runner_registration.rs。
- 報告（未検証）: connectRunnerSession: 両者とも既存 CONNECTED session を閉じ、新 session を作成して Runner を PAUSED にし、sessionId・restoreGeneration・schemaVersion を返す。限定比較では通常成功時の応答差は確認していない。根拠: src/app/api/runner/v1/session/connect/route.ts、src/control-server/runner-transport/runner-authentication.ts、crates/awop-control-plane/src/runner_session.rs。
- 報告（未検証）: unregisterRunner: 両者とも Runner・credential・binding を REVOKED、session を CLOSED にし、成功時は 204 を返す。既に完全失効した Runner への同じ credential による再試行も受け付ける。根拠: src/app/api/runner/v1/unregister/route-implementation.ts、src/control-server/runner-transport/runner-registration-removal.ts、crates/awop-control-plane/src/runner_unregister.rs、crates/awop-control-plane/src/runner_revocation.rs。
- 報告（未検証）: manageRunnerRepositoryBinding: 両者とも CATALOG で利用可能な project・repository を返し、TASK_READ_CONTEXT で binding ID を返し、AUTHORIZE で Runner と repository の binding を作成または再有効化する。限定比較では欠落した action は確認していない。根拠: src/app/api/runner/v1/repository-bindings/route-implementation.ts、src/control-server/runner-transport/runner-repository-setup.ts、crates/awop-control-plane/src/runner_repository_setup.rs、crates/awop-control-plane/src/runner_repository_setup_read.rs。
- 報告（未検証）: updateRunnerAvailability: 両者とも COMPLETE_SETUP で setup 完了と receipt intent を更新し、RECONCILE で session の鮮度と cleanup を確認して AVAILABLE または PAUSED を返す。限定比較では通常分岐の欠落は確認していない。根拠: src/app/api/runner/v1/availability/route-implementation.ts、src/control-server/runner-transport/runner-availability.ts、crates/awop-control-plane/src/runner_availability_device.rs。
- 報告（未検証）: registerRunner: 両者とも pairing code を消費し PAUSED Runner と ACTIVE credential を作成して credential envelope を返す。消費済み登録コードの再利用は reauthentication-required の 409 を返す。根拠: src/app/api/runner/v1/register/route.ts、src/control-server/persistence/runner-registration.ts、crates/awop-control-plane/src/runner_registration.rs。
- 報告（未検証）: reauthenticateRunner: 両者とも対象 Runner の pairing code を消費し、既存 ACTIVE／PREPARED credential を失効させて新 credential envelope を返す。既存 Runner は登録時の PAUSED・version 0 等の不変条件を満たす必要があり、変更済み Runner では成功しない。根拠: src/app/api/runner/v1/reauthenticate/route.ts、src/control-server/persistence/runner-registration.ts、src/control-server/runner-transport/runner-authentication.ts、crates/awop-control-plane/src/runner_registration.rs。
- 報告（未検証）: manageRunnerCredential: 両者とも inspect、verifyReplacement、finalizeCredentialRevocation、abortCredentialRotation、resolveCredentialRotation を扱い、credential の照会・PREPARED 作成・旧 credential の失効または交換の中止と decision／accepted を返す。限定比較では欠落した operation は確認していない。根拠: src/app/api/runner/v1/credentials/route.ts、src/control-server/runner-transport/runner-authentication.ts、crates/awop-control-plane/src/runner_credentials.rs。

## Follow-up

- なし
