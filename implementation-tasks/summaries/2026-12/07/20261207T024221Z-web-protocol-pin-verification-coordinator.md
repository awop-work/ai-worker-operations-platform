# WebのProtocol固定先の照合

- Worker: `coordinator`
- Attempt: G2のWeb依存候補の検証
- Outcome: `partial`
- Execution Repository: `web`
- Updated At: 2026-12-07T02:42:21Z

## 実行結果

StagingのWeb `b6fecf20b1d0` はProtocol `a716dbb4` を使っている。配布済みRust Control Planeと、このMacに導入済みのRust RunnerはProtocol `c0fc610e` を固定している。Stagingと同じWebソースを分離し、同じソースtreeを持つ新しいProtocolのTypeScript配布内容に対して検証した。候補差分は、依存宣言とlockfileの固定先に限った。

## 変更Path

- `package.json`
- `package-lock.json`

## 検証

- Protocolの `npm run build` に成功。候補のtreeとマージ済み `c0fc610e` のtree、契約の仕様ダイジェストが一致した。
- Webの `npm run typecheck` に成功。既存の `npm test` は通常84件、UI616件が成功し、失敗・スキップは0件。
- Webの `npm run build` に成功。分離環境にある上位のlockfileについてNext.jsが警告を表示した。依存は接続せず既存キャッシュから使用した。
- 依存パッケージのversion、Ajv、Node.js／npm要件が両Protocol版で一致することと、固定先を変えた候補差分の `git diff --check` を確認した。

## Findings

- ローカルの検証済み候補を用意した。GitHubでのWebの取り込み、クリーンなCIインストール、StagingへのWeb反映は未実施。
- WebのProtocol更新が残る間は、利用側すべてが同じ契約版を参照する移植完了条件を満たさない。

## Follow-up

- Webの通常CIによるlockfileからのインストールとビルドを確認し、承認された配布経路で候補を取り込む。
