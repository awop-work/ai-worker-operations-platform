# AWOP-09-19-C26 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-05T23:17:29Z

## 実行結果

このMacでRunnerのPATHにあるCodex 0.173.0を、通信を合成サーバーに限定して起動した。ユーザーのルールディレクトリは読み取れたが、Codex内蔵のアプリサーバークライアントが権限エラーで初期化に失敗し、解析要求は0件だった。

## 変更Path

- 製品コードの変更なし。

## 検証

- 隔離試験で合成loopbackポートに接続でき、別ポートとユーザーデータの読み取りが拒否されることを確認した。
- CodexのSQLite保存先だけを試験用一時領域へ指定して再実行した。アプリサーバーの初期化段階で停止し、合成要求には達しなかった。HOMEと既存設定は変更していない。

## Findings

- この結果だけで、インストール版Runnerの通常環境でCodexが開始できるか、子プロセスを作成するか、取消しで完全に停止するかは判定できない。[既存の停止試験](./20261205T153749Z-coordinator-macos-vfork-observation.md)

## Follow-up

- 署名済みの対象版を使い、許可済みの通常環境で解析の開始と停止を確認する。外部通信や機密データへの試験アクセスを緩めない。
