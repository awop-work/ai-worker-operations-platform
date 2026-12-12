# 承認済み契約の読取りと計画案再送の移植調査

- Worker Coordinator
- Attempt 旧版と配布版のWeb承認、Runner照会、結果再送の比較
- Outcome partial
- Execution Repository spec
- Updated At 2026-12-01T09:33:47Z

Web承認でリポジトリ評価を含む契約を用いると、承認は成功するが、Rust版Control Planeの応答では評価が抜け、Runnerが内容照合で停止する。同じ保存済み契約から当該項目だけを応答に戻した対照で、旧・Rust Runnerとも計画案を受理した。別に、4 MiBを超えた旧サーバーの実応答ではRust Runnerだけが受理しなかった。計画案の再送は初回を含め56回比較し、同一結果の再送と競合のいずれでも保存済みの行は変わらなかった。残る部分照合は528ソース。

[移植計画の調査結果](../../../../../awop-rust-migration-plan-20261122.md#103-配布rust版の移植漏れと互換性)
