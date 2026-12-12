# Runnerの承認済み計画案と結果IDの移植調査

- Worker Coordinator
- Attempt 移植前Runnerと配布Rust版の関数比較
- Outcome partial
- Execution Repository spec
- Updated At 2026-12-01T09:25:35Z

旧版と配布Rust版の計画案の読取りを50条件で比較し、47条件で受理した内容が一致した。操作が同じで計画案のタイトルだけが変わった場合に、旧版は結果IDを変え、Rustの生成式は同じ値を返す。4 MiBを1バイト超える合成の契約照会応答は旧版だけが受理した。再配送時の保存と実際の応答サイズの検証は残る。

[移植計画の調査結果](../../../../../awop-rust-migration-plan-20261122.md#103-配布rust版の移植漏れと互換性)
