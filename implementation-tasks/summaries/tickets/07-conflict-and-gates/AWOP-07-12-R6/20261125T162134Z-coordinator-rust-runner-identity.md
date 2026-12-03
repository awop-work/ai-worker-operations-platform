# AWOP-07-12-R6 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-25T16:21:34Z

## 実行結果

Rust ローカルプレビューにペアリングコード・再認証コードの発行、初回登録、再認証、資格情報の照会・更新を追加した。コード消費と資格情報発行を同一トランザクションに入れ、再認証は既存 Runner ID を用いる。更新処理は現行の復元世代、Runner、旧資格情報と更新ハンドルを照合する。

未統合ブランチの Remote Cancel 結果報告も反映済み。専用 DB で結果の再送、古い試行の拒否、予約解放と履歴・監査・依存通知の同時保存を検証した。56 操作を含む Linux ローカルプレビューのビルドとアーカイブの SHA-256 照合が完了した。

## 変更Path

- `crates/awop-control-plane/src/{browser,http,runner_registration,runner_credentials,runner_session}.rs`
- `crates/awop-control-plane/src/runner_remote_cancel_{claim,result,terminal}.rs`
- `README.md`

## 検証

- 登録と資格情報更新の反映後、`cargo test --workspace --locked --offline` の通常テスト45件が成功。専用 DB 条件のテストは対象外。
- `cargo clippy --workspace --all-targets --locked --offline -- -D warnings` が成功。
- 追加分の DB 動作と実 Runner 接続は未実施。

## Findings

- 証拠は旧版の `src/control-server/persistence/{pairing-code-store,runner-registration}.ts`、`src/control-server/runner-transport/runner-authentication.ts`、対応する Prisma migration。固定 Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。
- 登録済み行を再認証する際は旧版の登録状態・版の検査を引き継いでいる。実データに対する再認証の受入は未確認。

## Follow-up

- 統合済み Revert 結果の終端遷移、Revert 確認 API、残る Runner Task Workflow 経路を対応する。
