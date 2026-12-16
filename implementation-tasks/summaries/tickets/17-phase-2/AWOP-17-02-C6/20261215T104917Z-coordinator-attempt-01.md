# AWOP-17-02-C6 招待受諾とAppログインの接続の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-15T10:49:17Z

## 実行結果

招待の受諾を専用DBと模擬メールで確認した。同時に受諾しても所属と確認コードの消費は各1件で、別アカウント・取消し・期限切れでは参加できない。Webでは別タブでログインし、元の招待画面から再開できる。 [担当者の検証記録](./20261215T104430Z-slot-1-attempt-01.md)

## 変更Path

`3a3eecd75` に対する `crates/awop-control-plane/src/` の `browser_invites.rs`、`invite_issue.rs`、`invite_accept.rs` と `crates/awop-control-plane/tests/support/invite_delivery.rs`。内容IDは順に `b997133c`、`edeb4caf`、`efde3789`、`83167a68`。[初回](./20261215T102547Z-slot-2-attempt-01.md)の変更を維持した。

## 検証

- `cargo test --locked --offline -p awop-control-plane --lib invite` で4件合格。7日と10分の満了時刻を含めて拒否した。
- 使い捨てPostgreSQL 16に `awop-db apply-local` で移行し、`cargo test --locked --offline -p awop-control-plane --test browser_auth_http invite_delivery -- --ignored --test-threads=1` で1件合格、無視0件。試験環境は終了した。
- Web `368fa29b9` の `tsc -p tsconfig.test.json` と描画用ローダーを使う `node --test` で `tests/invite-acceptance` の28件が合格した。

## Findings

メールと参加前のHTTP応答にプロジェクト情報が出ないこと、招待時の役割、再発行、降格、ログアウト、競合とロールバックを検査した。Webは新しいタブで認証し、招待画面を再読み込みする設計。DB試験は合成セッション、Web試験は模擬応答を使った。

## Follow-up

実際のGitHubログインとメール配送は実施していない。
