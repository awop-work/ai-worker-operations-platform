# transport-binding-final-safety-review-20261101 実行Summary

- Task: transport-binding-final-safety-review-20261101
- Worker: slot-1
- Attempt: d5bd19cd-c1c0-48c7-9ee1-0ab0daf5aefb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T22:35:11.375Z

## 実行結果

提示されたパッチと現在のソースの範囲では、変更によって導入された具体的な欠陥は確認されませんでした。ただし、変更前コミットを取得できず、正確な before/after 差分と変更前の利用状況を独立に確認できなかったため、レビューは部分完了です。

## 変更Path

- なし

## 検証

- shasum -a 256 対象ソースと C1 テスト: 両ファイルとも契約で指定された SHA-256 と一致。
- git diff d7c046ed70ea -- src/control-server/runner-transport/task-transport.ts: 指定された変更前リビジョンをローカルで解決できず失敗。提示パッチと現行ソースを照合した。
- 4 リポジトリで artifactIngress と関連型を検索: 現行ツリーでは Control Plane の内部実装以外に該当なし。変更前の全呼び出し元の不在は確認できない。
- テスト実行・DB 接続: 契約の制約に従い未実施。

## Findings

- 報告（未検証）: 指摘事項なし。現行コードでは Event、Artifact、直接・キュー経由 Git report の各書込みトランザクションが対象 binding を最初に FOR SHARE で確認する。SQL は Prisma のタグ付きテンプレートで値をパラメータ化し、スキーマは projectId・repositoryId・runnerId の一意性を定義する（src/control-server/runner-transport/task-transport.ts:1671、prisma/models/runner.prisma:47）。
- 報告（未検証）: Artifact はロック後に MATCH を受理し、CONFLICT を拒否する。その他の失敗では必要な補償後、再びロックして MATCH を確認する。storage 未設定時は拒否し、汎用 ingress の acceptArtifact 契約は残っている（src/control-server/runner-transport/task-transport.ts:1595、src/control-server/runner-transport/task-transport.ts:389、src/control-server/runner-transport/task-transport.ts:3384）。
- 報告（未検証）: 現行の production options から任意 callback は除去され、package.json は private を指定している。現行の4リポジトリ検索では外部の参照を確認しなかったが、過去の呼び出し元の不在は現行検索だけでは証明できない。
- 報告（未検証）: C1 テストには4経路での認可後失効、未設定 storage の拒否、Event がロックを保持中の失効待ちのケースがある（tests/integration/awop-05-11-c1-task-transport.test.ts:1144）。実行結果、Artifact・Git report の実DB競合、DB障害やトランザクション timeout 時の動作は未検証。ロック待ちと Artifact Volume 操作はトランザクションの時間制限を共有するため、特に遅延時の補償と再試行の実動作は残る確認事項である。

## Follow-up

- 変更前コミット d7c046ed70ea と、必要なら4リポジトリの対応する変更前スナップショットをローカルで参照可能にし、提示パッチの完全性と当時の callback 呼び出し元不在を確認する。
- 別途進行中の C1 テスト結果に加え、実DBでの timeout・障害・競合時の Artifact 補償と各経路の失効順序を確認する。
