# Control Plane Rust のローカル移植

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T14:42:00Z

## 実行結果

Control Plane `26d9455` を起点とする Rust 作業ツリーに、固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` の HTTP 97操作中38操作を接続した。前回の23操作から、以下のローカル実装を追加した。

| 計画 | 新しく確認した操作 |
| --- | --- |
| C2 | Project 作成、管理者向けメンバー一覧・削除前確認・追加ロール、招待辞退、端末／ブラウザーからの Runner 登録解除 |
| C3 | Request 作成、保存済み会話と回答の表示、承認済み Task Plan、保存済み影響確認 |
| C4 | 実行直前の Lease 照会 |
| C7 | Draft 詳細と履歴の読み取り2経路 |
| C8 | Project 削除、競合処理と中断後の再開 |

## 変更Path

- `crates/awop-control-plane/src/` の HTTP、認証、Request、Map、Lease、削除と永続化。
- `crates/awop-control-plane/tests/` の旧形式の合成 fixture と隔離 DB 回帰。
- `Cargo.lock`、`crates/awop-control-plane/Cargo.toml`、`README.md`。

## 検証

- 既存 Prisma 79 migration を隔離 PostgreSQL に適用し、保存済みスキーマへ接続した。
- Request の同時再送は1行と監査1件。旧 TypeScript のコマンドと結果のダイジェストを使い、会話履歴・質問の回答と不一致の拒否を確認した。Map の変更で保存済み影響確認が `STALE` になった。
- Project の初期メンバーシップと Map の監査を旧形式で作成した。監査失敗を注入し、Project 作成がロールバックされた。
- 招待の同時辞退は状態変更と監査が1回だけ、端末登録解除は資格情報・Session・関連付けを同じトランザクションで失効した。
- 実行直前の Lease は旧 CLI と Web 受取、検証コマンド、発行済み Workflow Evidence のダイジェストを照合した。誤ったセッションやコマンド、期限切れを拒否した。
- Draft の2経路は同じ詳細・履歴を返し、不正な graph／履歴や機密に見える値を公開しなかった。Project 削除は実行中を拒否し、ストレージ失敗を補償し、古い処理が残る場合も回復できた。

## Findings

- 起動経路はローカルプレビュー。稼働中の旧 TypeScript 版の起動および CI は既存どおり。
- 担当報告の受入は対象ごとに判断した。会話、Draft、追加ロールを含むメンバー、影響確認、Project 作成では、初回報告に欠けた実装・互換性確認を Coordinator が補った。

## Follow-up

- 作業計画 C1〜C10 のうち、認証・権限の残操作、Request 承認／計画作成、Queue Claim と予約、Workflow／Finalizer、Map 更新、Audit 読み取り、常駐処理と正式リリースの実装が残る。
- 実 Web／Runner や外部 OAuth・メール・Git との連携、本番配布は今回の単体検証範囲外。
