# transport-binding-safety-independent-review-20261101 実行Summary

- Task: transport-binding-safety-independent-review-20261101
- Worker: slot-1
- Attempt: 6a831d3a-f50b-445f-8e10-16873636d3d0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T22:21:04.833Z

## 実行結果

指定された SHA-256 のソースを読み取り専用でレビューした。標準の暗号化 Artifact、Event、直接 Git、キュー経由 Git の各経路では、Binding の行ロックと受理処理が同じトランザクション内にある。一方、既存の注入型 artifactIngress には同じ保護がない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 指定値 9757ad8362f87ffbee85fadd4d48c71faaae457429c9c7e84d4589e182c7b072 と一致。契約に従いテスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: 【高】注入型 artifactIngress は Binding 失効と直列化されない。src/control-server/runner-transport/task-transport.ts:1601 は artifactStorage 未指定時に options.artifactIngress をそのまま返し、同:3385–3393 は別トランザクションの認可後にその関数を呼ぶ。認可後、呼び出し・保存前に失効がコミットすると、注入実装は失効後も受理・保存できる。注入契約にはトランザクション引数がないため、呼び出し側の短い再確認だけでは競合を閉じられない。既存契約を維持する必要があるなら、失効と競合する行ロックを注入処理の完了まで保持する設計が必要。現在の production composition がこの注入経路を使用するかは、指定された読取範囲内では確認できなかった。
- 報告（未検証）: 【確認した事実】src/control-server/runner-transport/task-transport.ts:1672–1686 の FOR SHARE は、prisma/models/runner.prisma:66 の一意な project/repository/runner 行を対象にし、src/control-server/persistence/repository-runner-binding.ts:839–847 の失効 UPDATE と競合する。Event、標準 Artifact、直接 Git、キューへの Git 受理は、それぞれ受理トランザクション内でロックを取得し、コミットまたはロールバックまで保持する。失効済み・欠落行は拒否される。キュー投入後の実行時点まで Binding が有効であることを、このロック自体は保証しない。
- 報告（未検証）: 【確認した事実】標準 Artifact の一致リプレイはロック後の precheck で返り、競合は作成・補償前に拒否される。src/control-server/persistence/artifact-lifecycle/staging.ts:503–563 の補償は既存 Metadata があれば本体を保持する。今回の差分により既存の暗号化本体が削除・上書きされる具体的な経路は確認できなかった。
- 報告（未検証）: 【未検証の懸念】標準 Artifact は Binding の共有ロックを、Quota と staging の DB 操作、暗号化、volume.put、Audit 追加およびコミットまで保持するため、遅いストレージやトランザクション待ちの間は失効も待機する（task-transport.ts:1620–1651、artifact-lifecycle/storage.ts:114–180）。許容遅延や競合時のタイムアウト挙動は実行せず、実環境の設定も確認していない。
- 報告（未検証）: 【未検証の懸念】Artifact の例外後の再確認では別トランザクションで Binding を再ロックする（task-transport.ts:1653–1667）。書込みがコミットした直後に失効した場合、保存済みの一致結果を確認する前に拒否され得る。また再確認自体の DB エラーは元の例外を置き換え得る。前者は失効後の受理を避ける方針と両立する可能性があり、期待する応答・診断契約は確認できていない。

## Follow-up

- 注入型 artifactIngress を利用する構成と、その保存処理を失効と直列化する方法を確認する。
- 専用テスト環境で、各受理経路と失効の両方のロック取得順、Artifact の遅い volume 書込み、コミット直後の失効と再送を検証する。
