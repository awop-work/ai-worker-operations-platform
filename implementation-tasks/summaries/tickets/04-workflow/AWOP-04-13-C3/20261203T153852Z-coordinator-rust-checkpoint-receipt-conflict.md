# AWOP-04-13-C3 同じCheckpoint IDの再送と競合

- Worker: Coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T15:38:52Z

## 実行結果

Control PlaneのCheckpoint保存処理で、保存済みのメタデータと証拠を照合する。同じID・同じ内容の再送を冪等とし、内容の差、片側の行の欠落、ダイジェスト不一致を保存時の競合として扱う。旧TypeScript版とRust版の証拠を照合できる。新規保存では、同じトランザクション内で両方の行を読み戻して確認する。

公開結果APIと永続キューは、旧版と同じく、認証された停止結果とCheckpointの保存結果を独立に扱う。同じ停止結果IDに異なる本文が届いた場合の既存の拒否も維持する。

## 検証

- Control Plane `3dc0c73` の作業ツリーでライブラリの対象試験2件成功。Workerの実行ファイルを対象とした試験は0件だったため、ライブラリを指定して実行した。
- 既存ローカルPostgreSQLの一時DBで全80 Migrationを適用・照合。実行済みのDB試験1件で新規保存、同内容の再送、旧証拠との照合、同ID別内容、存在しない元命令の未保存、ロールバックを確認した。一時DBは削除した。
- `git diff --check` 成功。

## Follow-up

同じ証拠を、正規の結果APIから同期処理と永続キューの両方を通して確認する。現在のDB試験は保存処理を直接実行している。
