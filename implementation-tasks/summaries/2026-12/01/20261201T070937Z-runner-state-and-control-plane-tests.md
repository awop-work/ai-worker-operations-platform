# Runnerの状態保存とControl Planeの追加検証

旧Runnerはローカルのタスク状態を別プロセスが短時間ロックしていても、その1回で保存できた。Rustはロック解放前にエラーを返し、解放後に再実行すると保存できた。担当者向けタスク一覧を読む100組では、Control Planeの旧版とRust版のHTTPステータスと応答本文がすべて一致した。[移植計画の調査結果](../../../../../awop-rust-migration-plan-20261122.md#103-配布rust版の移植漏れと互換性)

配布版の既存Rust試験のうち、Finalizer関連5件と単一プロジェクトのバックアップ復元1件が、専用のローカルDBで成功した。Control Planeは既定147件、ignore指定32件すべてを実行済み。部分照合の旧ソースは534件（Control Plane 442、Runner 92）。[移植計画の調査結果](../../../../../awop-rust-migration-plan-20261122.md#103-配布rust版の移植漏れと互換性)
