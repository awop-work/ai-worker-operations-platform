# review-g2-browser-removal-ci-retirement-f9c1ecf 実行Summary

- Task: review-g2-browser-removal-ci-retirement-f9c1ecf
- Worker: slot-1
- Attempt: 11b0db5b-ad59-4b89-badb-519e510063b7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:39:13.491Z

## 実行結果

旧ゲートの主要な Browser 削除・ロールバック・接続競合・再認証競合は Rust 候補に対応し、関連 Summary は追加した実 DB 試験2件の成功を記録している。一方、資格情報発行を削除より先に確実に完了させる旧テストの順序は、Rust の競合試験や実行証跡からは確定できない。旧ゲート廃止前に、この順序の実 DB 回帰条件と統合候補の必須 CI 成功を確認する必要がある。

## 変更Path

- なし

## 検証

- 読み取り専用の git show、rg、sed、cat: 旧 26d9455、base ce546746 の対象テスト、Rust 候補の対象コードと指定 Summary を照合。制約に従いテストは実行していない。

## Findings

- 報告（未検証）: 観測: 旧テストの匿名 401、不正 Origin 403、他人・不存在 404、対象と他 Runner の状態維持、2 Project にまたがる削除、重複削除 204、PREPARED を含む資格情報・接続・両 binding の失効、設定一覧からの除外、削除後の接続拒否は、候補 crates/awop-control-plane/tests/runner_session_http.rs:891 の browser_removal_is_authenticated_atomic_and_project_wide に対応する。最後の binding 更新失敗による全状態のロールバックも同試験に対応する。
- 報告（未検証）: 細部の差: 旧テストは両 204 の空本文、各資格情報の REVOKED と revokedAt、各 session の CLOSED と closedAt、既存 credential の verifyRequest と connected principal の null を明示する。Rust 試験は 204 の本文を検査せず、assert_revoked は資格情報が ACTIVE/PREPARED でないことと session が CLOSED であることを検査するが、失効日時や既存 session の認証・principal を直接検査しない。接続後の credential 再利用は 401 で確認する。これらは厳密な assertion の差であり、欠陥の証明ではない。
- 報告（未検証）: 観測: 旧 session 接続と削除の競合は、同じ Browser 試験の3操作 join と最終失効・再接続拒否に対応する。旧 pairing 再認証競合、旧 identity の失効、再試行拒否、新規登録の別 ID は、同ファイル:1017 の browser_removal_racing_reauthentication_cannot_revive_runner に対応する。ただし競合の勝者は固定されず、再認証成功時だけ返された新 credential の接続拒否を検査する。旧試験が全資格情報を REVOKED としたのに対し、こちらは ACTIVE/PREPARED が0件であることを検査する。
- 報告（未検証）: 未解決: 旧 tests/integration/runner-registration-removal.test.ts の issuance テストは、発行トランザクション内で新 credential を作成して保持し、削除を開始した後に発行を commit する順序を設定する。削除成功、全 credential の REVOKED、新 credential の使用拒否、削除後の再発行拒否を要求する。Rust の非決定的な再認証競合がこの順序を実際に通った証拠はなく、認可競合や Runner 自己失効の成功も Browser 削除と発行の同じ経路の証明ではない。旧テスト自体も削除が lock 待ちに到達したことまでは明示的に確認していない。
- 報告（未検証）: コード上の根拠: crates/awop-control-plane/src/runner_registration.rs:268 の再認証は SERIALIZABLE transaction 内で pairing code を lock し、:365 の check_registered_runner が対象 Runner の条件付き UPDATE により行 lock を取得してから :337 で credential を発行・commit する。src/runner_revocation.rs:30, :110 の Browser 削除も SERIALIZABLE で同じ Runner 行を FOR UPDATE し、ACTIVE/PREPARED の credential と接続・binding を失効する。src/browser.rs:688 は serialization failure/deadlock を最大3回試行する。この構造は発行先行の安全性を支持するが、当該順序の実 DB 実行を証明しない。
- 報告（未検証）: 提案: 最小の厳密な回帰は、実際の再認証による credential 発行を commit 前に保持し、Browser 削除が同じ Runner 行で待機していることを確認してから commit し、削除 204、発行済み credential の REVOKED と使用拒否、削除後の再認証拒否を確認すること。crates/awop-control-plane/tests/runner_session_http.rs:594 の RemovalFixture と OwnerBrowser、:1275 の blocked_connection が再利用候補。ただし既存 HTTP 発行処理は transaction を内部で commit するため、発行後・commit 前の決定的な同期には適切なテスト用フック等が必要であり、単に SQL で行 lock を保持するだけでは実発行経路の証明にならない。
- 報告（未検証）: 実行証跡: implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R26/20261208T091950Z-coordinator-rust-browser-runner-removal.md は追加 Browser 実 DB 試験2件の成功を報告し、旧ゲート維持と統合候補の必須 CI 確認を follow-up としている。競合の実際の勝者や発行先行順序は記載されていない。

## Follow-up

- 旧 assertion の厳密な移行が必要なら、空本文、失効日時、既存 session の認証拒否を Rust の Browser 試験で明示的に確認する。
- 発行先行・削除待機の決定的な実 DB 試験と、統合候補の必須 CI 結果を確認したうえで旧ゲートの廃止を判断する。
