# AWOP-07-12-R6 Runner認証のRust回帰試験

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v10`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:28:08Z

## 実行結果

旧 `control-plane@26d9455` の `awop-07-12-r6-runner-authentication.test.ts` が要求する認証境界をRustで確認した。登録時に、発行されたCredentialの用途別Digestが1件保存され、保存行には平文がなかった。同じPairing Codeの再送は再認証を要求し、新規登録や資格情報の追加は発生しなかった。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `runner_authentication_persists_only_a_digest_and_fences_a_live_session` は専用PostgreSQLで1件成功、失敗・スキップ0件。再接続後のHeartbeatで旧Session、失効Credential、誤った世代、別Runner、資格情報なしを拒否した。拒否時に両Session行は変わらず、有効な現Sessionの要求が通った。
- Rustフォーマット、対象Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧TypeScript内部のPrincipalオブジェクトに対する検証は、Rustの実HTTP入口で、要求内容だけでは認証を通らないことを確認した。復元世代の更新を伴う再認証は先行試験の証拠を使用した。 [旧ゲートの照合](../../../2026-12/08/20261208T102345Z-review-g2-runner-authentication-f9c1ecf-slot-2-attempt-01.md)

## Follow-up

- G2の最終候補の必須CIで新規試験の実行を確認する。旧CIゲートは現行版に残っている。
