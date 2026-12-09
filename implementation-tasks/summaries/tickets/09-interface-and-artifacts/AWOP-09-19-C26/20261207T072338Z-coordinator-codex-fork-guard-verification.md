# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 実Codexの停止保留理由と子プロセス制限の確認
- Outcome: partial
- Execution Repository: runner、spec
- Updated At: 2026-12-07T07:23:38Z

## 実行結果

Codex 0.174.0のApp Serverを既存Runnerの監視付き起動で再試験した。監視の登録と起動・終了のイベントはそろい、子プロセスの生成が観測された。現行Runnerは子が生成されると停止完了を確定できず、`RELEASE_BLOCKER` を返した。

同じMacの別試験では、RunnerがGit読取などで使う既存の子プロセス生成制限を適用した。App Serverの初期化応答を受け取り、親プロセスを終了・回収して `SAFE_STOP` を確認した。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`。
- Runnerの製品コードは変更なし。

## 検証

- 実ユーザーのホームと通信を遮断し、空の試験用ホームでApp Serverの起動・停止を行った。監視付き起動と既存の子プロセス制限付き起動で各1件成功した。
- macOSのシステム側の管理設定同期だけを許可した別のローカル `codex exec` 試験では、管理設定の同期エラーが続き、合成サーバーのモデル要求は0件だった。実ホームと合成サーバー以外へのアクセスは遮断した。

## Findings

既存制限はApp Serverの初期化と停止で成立した。解析を開始して有効な提案を返せるか、解析中の取消しと再起動後の通知が成立するかは未確認。

## Follow-up

承認済みの管理設定と試験用の入力で、子プロセス制限付きCodexが初期解析を正常完了できること、および同じ条件で途中停止して再起動できることを確認する。
