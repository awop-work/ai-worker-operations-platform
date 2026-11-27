# 招待受諾と Request 承認の Rust 移植

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T15:30:05Z

## 実行結果

Rust プレビューで97操作中50操作を利用可能にした。C2 の招待受諾と、C3 の Request 承認・Runner 会話コマンドの受取を追加した。

## 変更Path

- `crates/awop-control-plane/src/` の招待受諾、Request 承認、会話受取、起動設定。
- `crates/awop-control-plane/tests/browser_auth_http.rs` の隔離 DB 回帰。
- `README.md` の起動説明と操作一覧。

## 検証

- 招待受諾は既存の確認コードの文脈付き HMAC と試行上限を使う。誤入力、上限到達、同時受諾、既存メンバーのときのコード消費・監査の巻き戻しを確認した。
- Request 承認は最新の未承認 Contract と Request の版を照合する。同じ操作キーの同時再送で承認・監査・計画コマンドが一件ずつ保存され、利用可能な Runner がいないときは従来どおり承認だけが保存された。
- Runner の同時受取では片方だけが受け取った。期限後は同じコマンドを再取得でき、許可された保存済み会話と未適用の結果は再接続先へ移った。旧接続と旧世代を拒否した。
- Rust workspace の通常45件と隔離 PostgreSQL のブラウザー回帰が成功し、Linux x86_64 のビルドとフラグによる50操作の目録を確認した。

## Findings

- Request 承認の再送照合には、保存する承認 ID に Request・Requester・入力版・操作キーを束縛した識別子を使う。Runner 向けコマンドの JSON とダイジェストの形式は既存の会話ストア形式。
- 招待のメール送信、実 Runner での会話処理、Staging／本番切替は今回の検証範囲外。

## Follow-up

C3 には会話の書き込み・結果の適用、初期計画の生成・適用が残る。C4〜C10 の残作業は移植計画を参照。
