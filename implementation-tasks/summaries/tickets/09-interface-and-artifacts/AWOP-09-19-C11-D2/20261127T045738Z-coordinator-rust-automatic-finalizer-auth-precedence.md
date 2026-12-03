# AWOP-09-19-C11-D2 自動 Finalizer の公開エラーの順序を維持

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:57:38Z

## 実行結果

旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の `src/app/api/runner/v1/finalizer/route.ts` に従い、外側の入力形式を確認した後、Runner の認証と Project 権限を照合してから Snapshot と各段階の入力を検証する。認証情報が無効なら401、Project 権限がなければ403、認証と権限が有効でも Snapshot ID が無効なら400を返す。有効な認証で復元世代や段階の構造が不正な場合は、旧版と同じ503の公開理由を返す。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`

## 検証

- 旧版の Finalizer HTTP 公開理由のテスト1件が成功。
- 合成 PostgreSQL の Rust HTTP 入口で401・403・400・503の順序と、拒否された要求によるキュー・Task・監査の更新がないことを確認した。設定 OFF と Controller のロック競合を含む既存ケースも成功。
- キャッシュ済み依存で Rust 139件、専用 PostgreSQL 15件、ライブラリ Clippy と整形が成功。
