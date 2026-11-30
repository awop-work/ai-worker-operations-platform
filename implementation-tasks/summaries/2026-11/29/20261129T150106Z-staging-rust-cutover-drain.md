# Staging VPSのRust切替前検査

2026年11月29日（UTC）、VPSでControl Planeの稼働状態と、同じソースコミット `c19e46df` からビルドしたRust候補を確認した。稼働リリースは `control-plane-c19e46df24b8-95c4e895d22c7ddd`（TypeScript互換版）。systemdはactive、VPS内のヘルスチェックはHTTP 200で、新規受付は開いていた。[直近のStaging配布](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46216704067)

VPSに保管済みのRust候補 `control-plane-c19e46df24b8-9e61b45f28543602` の `awop-db check-local` は、Staging DBのマイグレーション履歴80件すべての一致を確認した。`check-drain-local` は未解決の会話1件で停止した。実行中Execution、有効Lease、Finalizer、Remote Cancel、結果不明の汎用Command、安全処理、委譲中の解析はいずれも0件だった。

読み取り専用のトランザクションで確認したところ、10月9日01:37 UTCにRunnerが会話の指示を受け取って以来、Control Planeに結果の受領記録がない。指示は `CLAIMED`、元のセッションは `CLOSED`、Runnerは `REVOKED`、リクエストは `CLARIFYING`。現行版は、会話を引き継ぐ新セッションにも同じRunner IDを要求する。別端末に再配信してもこの指示の結果は確定しない。[配布版の会話取得処理](https://github.com/awop-work/awop-control-plane/blob/c19e46df24b8c4e3fd3fe1fe3c016cc68a52ed99/src/control-server/persistence/request-conversation-operation-repository.ts#L585)

現在の検証用MacのRunner状態ディレクトリには `conversation-journal.json` がなく、この端末の記録からは当時の結果を確認できなかった。申告済みの試験順を変更しても、この1件は排出検査に残る。

今回の検査で配布は開始していない。現在の受付と会話記録を保持し、元の実行結果または結果不明のまま扱う復旧手順の確認を待つ。[Staging切替手順](https://github.com/awop-work/ai-worker-operations-platform/blob/c5043cd6731b4af17fae0d1a3f622297753b639f/deployment/staging/README.md#L138)
