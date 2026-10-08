# AWOP-03-13-D1: Control Planeの全Map事実取得

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-03-13
- 対応AC：該当なし
- 依存：AWOP-03-13-D0

## 目的

保存済みMapの通常件数・bytesによる切捨てを除き、完全snapshotを取得する。結果適用Transactionだけ30秒以内で再照合と原子的保存を行い、大きなMapが既定5秒で中断される問題を修正する。

確定済みCURRENT Mapの安全な構成要素・code graph・関係を取得し、16KB・64Node・128Edgeの切捨てを除去する。project/generation/permissionを維持する。

## Write Scope

- `src/control-server/request/request-intake-repository-maps.ts`
- `src/control-server/persistence/request-conversation-operation-repository.ts`
- `tests/unit/request-intake-repository-maps.test.ts`

## 受け入れ条件

- [x] 親Ticketの設計と該当ACを満たす。
- [x] 局所的な回帰・拒否Test、型検査、差分確認を行い、未確認境界を報告する。

## 検証

- [x] 対象Testと型検査。

reader単体8件、局所型検査・Compile・Lint、関連Buildと差分確認成功。4,200ファイルの全Mapを含む実DB67ケースが失敗・skipなしで成功した。既定5秒の結果適用TransactionはP2028を再現し、30秒の限定上限で原子的保存を確認した。最終レビューにblockerなし。外部AIでの新しい会話は未実施。
