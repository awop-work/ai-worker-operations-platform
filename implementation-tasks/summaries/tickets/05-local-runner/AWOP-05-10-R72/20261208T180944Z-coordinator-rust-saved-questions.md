# AWOP-05-10-R72 保存済みの質問と個別回答のRust実DB試験

- Worker: Coordinator
- Attempt: Workerの変更を候補 `8fe43108` に統合して検証
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T18:09:44Z

## 実行結果

既存の認証済みHTTP試験に、Runnerが返した2件の質問を保存し、公開の回答経路で指定の1問だけを解決する検査を追加した。もう一方の質問と既存の会話履歴が残ること、退会後は質問を読めず質問行も変わらないことを確認した。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 既存のローカルPostgreSQLに用意した専用DBへ81本のマイグレーションを適用し、CIと同じ `finalizer_ci.sql` を投入した。
- `web_conversation_preserves_one_operation_through_runner_reconnect` が成功。失敗・skipは0件。Rustの試験コンパイル、書式、差分検査も成功した。

## Findings

- 旧試験に含まれる別Project・別利用者・セッションの失効・復元世代の確認は、手動ジョブの撤去に向けて既存認可試験と引き続き照合する。

## Follow-up

- 手動受付ジョブに残る質問以外の契約、CLI承認、初期解析の設定と再開、実Runnerとの会話を現行Rustの試験に対応づける。
