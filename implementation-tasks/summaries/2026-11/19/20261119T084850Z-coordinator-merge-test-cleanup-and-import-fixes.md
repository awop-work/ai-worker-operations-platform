# AWOP テスト整理とテスト用import設定のマージ

- Worker coordinator
- Attempt PR作成・検証・マージ
- Outcome completed
- Execution Repository spec
- Updated At 2026-11-19T08:48:50Z

## 実行結果

[テスト整理の差分](20261119T075721Z-coordinator-remove-obsolete-ci-test-targets.md)に、エディタがテストのNode.js型とリポジトリ内パスを解決するための設定を加えた。5リポジトリでPRを作成し、最新コミットのCI成功後にマージした。Control PlaneとWebは、mainへのPRマージが本番デプロイを起動するためdevelopへ取り込んだ。

| リポジトリ | PR | マージ先 | マージコミット | 削除 | 残存 |
|---|---|---|---|---:|---:|
| Control Plane | [#158](https://github.com/awop-work/awop-control-plane/pull/158) | develop | `926772ffe2e8` | 786 | 2,912 |
| Runner | [#57](https://github.com/awop-work/awop-runner/pull/57) | main | `ceec19caf5a8` | 170 | 1,281 |
| Web | [#53](https://github.com/awop-work/awop-web/pull/53) | develop | `5583733c9cd3` | 91 | 640 |
| Protocol | [#20](https://github.com/awop-work/awop-protocol/pull/20) | main | `81074ac10f05` | 4 | 272 |
| Spec | [#256](https://github.com/awop-work/ai-worker-operations-platform/pull/256) | main | `9ce6c9578227` | 2 | 116 |
| **合計** | | | | **1,053** | **5,221** |

[監査台帳](../../../../docs/audits/2026-11-18/test-case-decisions-current.tsv)と[再判定台帳](../../../../docs/audits/2026-11-18/test-case-immediate-deletion.tsv)を照合した。残存5,221件のうち、最初から残すとしたものは4,795件、再判定で残すとしたものは426件。集計にはWebの手動ブラウザ確認13件とProtocolの型契約14件も含む。

## 変更Path

- Control Plane・Runner・Web・Protocolの `tests/tsconfig.json` と、Control Planeの単体・統合・負荷テスト用設定を追加。Specは `scripts/tsconfig.json` を追加した。
- Protocolの `package.json` と `package-lock.json` にNode.js 24系の開発用型定義を追加した。
- テスト整理差分は前回記録を参照。監査台帳と作業記録はローカルに保存した。

## 検証

- TypeScript言語サーバーで5リポジトリの `node:test` と、Control PlaneのBaseline Draft Repository importの解決を確認した。
- GitHub CIは全PRで成功した。Control Planeの必須DB検証では102件とResult継続11件が成功し、失敗・スキップは0件。RunnerとControl Planeで初回に発生したSwiftのタイムアウトおよびGitテスト用プロセスの終了確認エラーは、最新コミットのCIでは再現しなかった。
- 5件のマージコミットのファイルツリーが検証したPRの先端と一致した。ローカルも各マージ先に早送りした。

## Findings

- Protocolの実行テストを一括で型検査すると、今回のimportエラーとは別の診断が57件ある。削除前後を同じ設定で比較し、診断の内容と件数が一致した。既存の公開契約の型検証と実行テストは成功した。

## Follow-up

なし。
