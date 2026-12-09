# AWOP-09-19-C26 macOSでのvforkの観測

- Worker: Coordinator
- Attempt: 起動前に登録したSupervisor停止観測の追加対照
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T15:37:49Z

## 実行結果

macOSの `NOTE_FORK` は、確認済みの `fork` と `posix_spawn` に加え、`vfork` で生成された子が直ちに `exec` する場合も通知した。比較した条件はすべて親の `exec` 前に観測を開始した。

## 変更Path

- 製品コード、試験コードの変更なし。

## 検証

- 同じ合成実行物で子生成なしと `vfork` ありを各8回実行した。`NOTE_FORK` は子生成なしで0回、`vfork` ありで8回。全16回で親の起動と終了を観測した。起動した子を回収した。

## Findings

- 直接の子を生成したプロセスに、安全な子なし停止の判定を適用しない追加根拠となった。子孫がすべて消滅したことや、実Codexの動作は今回の観測範囲外。[起動前の観測](20261205T151253Z-coordinator-pre-exec-observer-proof.md)
