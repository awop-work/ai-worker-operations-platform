# review-g2-runner-authentication-f9c1ecf 実行Summary

- Task: review-g2-runner-authentication-f9c1ecf
- Worker: slot-2
- Attempt: 1d70e509-74bf-4139-abfd-fa41ef3d23cd
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:23:45.250Z

## 実行結果

旧コミット 26d9455 の指定された単一テスト全体を、Rust の固定 base tree ce546746 と G2 v9 の既存テストに照合した。再認証と再接続の主要部分は対応するが、登録コードの再利用拒否、発行された credential の保存形式、認証済み session を使う後続 request の検証には追加証拠が必要。ファイル変更、DB 接続、外部通信、テスト実行は行っていない。

## 変更Path

- なし

## 検証

- Read-only source inspection and git show of 26d9455 and ce546746: 指定された旧テスト、Rust テスト、関連認証実装と要件を静的に照合した。Rust の DB テストはいずれも実行していない。G2 v9 作業ツリーの HEAD は 1486710a73a2f9a3a3a20bd8e385ff8f64adc385。

## Findings

- 報告（未検証）: 事実: 旧 tests/integration/awop-07-12-r6-runner-authentication.test.ts@26d9455:130 は登録成功、保存 credential の Runner への紐付け、64 文字 digest、平文との不一致と保存行中に平文がないことを検証する。G2 v9 crates/awop-control-plane/tests/runner_session_http.rs:116-138 は登録成功と現 generation を検証するが、発行された credential の保存行を検証しない。ce546746 の crates/awop-control-plane/src/auth.rs:233 以降の synthetic_hmac_vectors_and_invalid_inputs は目的別の既知 HMAC 値を検証するが、登録経路がその digest を保存した証拠ではない。旧テスト自体も環境・用途を変えた digest の比較までは行っていない。
- 報告（未検証）: 提案: G2 v9 の restore_reauthentication_preserves_runner_identity_and_revokes_old_credential に登録直後の DB assertion を追加し、返却された Runner に属する credential が一件で、保存 digest が平文を含まず、設定済み環境・RunnerDeviceCredential purpose・記録された key version で導出した digest と一致することを確認する。別 purpose または環境の digest と一致しないことも確認すれば scoped hashing を経路まで結び付けられる。
- 報告（未検証）: 事実: 旧テスト@26d9455:143-146 は同じ登録 pairing code の再送が reauthentication-required になると検証する。G2 v9 runner_session_http.rs:165-183 は再認証コードの再利用を拒否するが、登録コードの再利用は同じ assertion ではない。提案: 登録成功直後に同じ /api/runner/v1/register request を再送し、拒否 response と Runner・credential 件数が増えないことを検証する。
- 報告（未検証）: 事実: 旧テスト@26d9455:148-209 の現 generation、同一 Runner での再認証、新 generation と新 credential、旧 credential REVOKED・新 credential ACTIVE は、G2 v9 runner_session_http.rs:138-176, 202-210 が登録から restore を経た経路で対応する。後者は旧・新 credential の各 status を個別 ID ではなく Runner 当たりの件数で検証する。旧 credential による connect の拒否は同ファイル:190-200 に対応する。
- 報告（未検証）: 事実: 旧テスト@26d9455:229-236, 267-274 の再接続後に一方が CLOSED、他方が CONNECTED、Runner が PAUSED という境界は、ce546746 および G2 v9 の reconnect_validates_device_and_preserves_one_connected_session（G2 v9 runner_session_http.rs:216-337）が対応する。Rust テストは previousSessionId を明示し、同一再接続の競合でも一方だけ成功すると検証する。
- 報告（未検証）: 事実: 旧テスト@26d9455:238-265 は現 session の検証済み principal が Runner・owner・session・generation を持ち、偽の平文 principal、旧 session、旧 credential、誤 generation を拒否すると検証する。G2 v9 runner_session_http.rs:277-293, 338-345 は connect 時の不正 credential・誤 generation・失効 credential を拒否するが、このテスト内では再接続後の後続 request に対する旧 session の拒否や principal の完全な紐付けを確認しない。旧 principal の非偽造性は Rust の公開経路と型の設計に照らして評価する必要がある。
- 報告（未検証）: 提案: 同じ再認証・再接続 fixture で、認証済み Runner 用の実 route に現 credential と現 session を渡して成功を確認し、旧 session、旧 credential、誤 generation、別 Runner ID をそれぞれ拒否させる。成功側では可能な範囲で owner・Runner・session・generation に依存する結果を確認し、単なる request body が認証済み identity として扱われないことを示す。
- 報告（未検証）: 未解決: 指定 requirements/07-conflict-and-gates.md:358-362 は再接続後の安全な整理と PAUSED を規定するが、credential hashing や pairing code の詳細な仕様はこの指定範囲からは確認できない。既存の該当 DB テストは #[ignore] 付きであり、CI で実行されるかは指定された読取範囲だけでは確認していない。

## Follow-up

- なし
