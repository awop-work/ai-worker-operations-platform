# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: WebのProtocol更新をStagingへ配布
- Outcome: `completed`
- Execution Repository: `web`、`spec`
- Updated At: 2026-12-07T13:55:29Z

## 実行結果

[Web PR #58](https://github.com/awop-work/awop-web/pull/58)を取り込んだ `68adf446fa8f62ad686fc119093577ebbbd7f5d4` を、StagingのWebリリース `web-68adf446fa8f-26e559ad2ba9c16f` として反映した。Staging Web、Rust Control Plane `80a6048`、このMacのRust Runner 0.2.5はProtocol `c0fc610e` に揃った。

## 変更Path

- 新規ソース差分なし。配布したWebの変更は `package.json` と `package-lock.json`。
- specの `docs/migrations/rust/compatibility-matrix.md` に稼働確認を記録した。

## 検証

- [配布前検査](./20261207T134055Z-coordinator-web-protocol-staging-preflight.md)が成功した。同じ中央Workflow `68291e3` のビルド・梱包手順と、既存Linux amd64 Node.jsイメージを使った。固定lockfileの依存取得、Next.js Build、TypeScript、アーカイブ・service unit・manifestのSHA-256照合に成功した。
- Macの既存SSHでWebの成果物を転送した。配布スクリプトがWebの起動とHealthを確認した。別の読み取り確認でもWebのリンク先、WebとControl Planeの稼働、両サービスのループバックHealthを確認した。配布済みの依存宣言・lockfileは `c0fc610e` を示した。
- 最初の追加照合ではSSHの接続ユーザーにWebリリースの読取権限がなく、Webサービスの利用者権限で読み直した。再配布や再起動は行っていない。

## Findings

中央自動配布には利用可能Runnerがなく、待機中の実行を取り消してMacから配布した。配布物のGitHubへのアップロードは行っていない。更新対象はStaging Webに限定した。

## Follow-up

- G1のFinalizer復旧、初期解析停止、一般Taskの実機受入を個別の条件で確認する。
