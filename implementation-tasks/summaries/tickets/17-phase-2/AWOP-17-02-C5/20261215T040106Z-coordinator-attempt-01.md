# AWOP-17-02-C5 2タブからのログアウトとサーバー側の失効

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: web, control-plane
- Updated At: 2026-12-15T04:01:06Z

## 実行結果

[Web #68](https://github.com/awop-work/awop-web/pull/68) の `57ce813eb6` と [Control Plane #202](https://github.com/awop-work/awop-control-plane/pull/202) の `a0d824e2db` を組み合わせた。Chromeの2タブで同じログインを使い、利用者メニューと連携画面からそれぞれログアウトした。両方でタブの表示とDBの失効が一致した。

## 変更Path

- 製品コードの追加変更はない。隔離したコピーでWebの `src/app/current-user/`、`src/app/project-settings/`、`src/app/session-activity.tsx` と `src/browser/session-activity.ts` を使用した。
- サーバーは `crates/awop-control-plane/tests/browser_auth/github_session.rs` の模擬認証を使い、実際のログアウトと本人照会のHTTP処理を専用PostgreSQLに接続した。

## 検証

隔離環境の通し試験を `cargo test --locked --offline --lib integrated_session_through_tabs -- --ignored` で起動した。1つ目のタブで連携の応答を待たせ、2つ目でログアウトした。試験ごとに空のブラウザープロファイルを使用した。

| 確認した結果 | 利用者メニュー | 連携画面 |
| --- | ---: | ---: |
| ログアウトの回数と応答 | 1回、204 | 1回、204 |
| ログイン画面に戻ったタブ | 2 | 2 |
| 失効前のセッションで本人照会 | 401 | 401 |
| 別セッションで本人照会 | 200 | 200 |
| ログアウト後のプロジェクト再取得 | 0回 | 0回 |

## Findings

各試験で、ログアウトしたセッションの暗号化済み連携情報だけがDBから消え、別セッションの情報は残った。連携処理の模擬応答をログアウト成功の160ミリ秒後に返そうとした時点で、ブラウザーは既に接続を閉じていた。遅れて成功応答を受け取る場合は別の画面試験で確認した。

## Follow-up

ログイン先のプロバイダーとリポジトリ登録応答は模擬した。[実際の登録・解析予約](../../../../17-phase-2/tickets/AWOP-17-02-C4.md)は後続で確認する。専用DBでの認証移行は[別の試験](../../../../17-phase-2/tickets/AWOP-17-02-C3.md)に分けた。
