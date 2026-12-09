# AWOP-10-02 Staging配布の成功記録保存

- Worker: coordinator
- Attempt: 改訂3の差し戻しと改訂4の受け入れ
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T08:45:34Z

## 実行結果

Stagingの配布ジョブで、成功SSH応答から対象の配布記録を照合・保存する処理を既存のRust CLIへ移した。環境・配布ID・チェックサム・実行番号と試行番号が一致する記録だけを、同じ保存先へ原子的に置き換える。 [初回のWorker報告](20261205T083839Z-slot-1-attempt-03.md) [修正報告](20261205T084534Z-slot-2-attempt-04.md)

## 変更Path

- `deployment/staging/deploy.sh`
- `tools/awop-ops/src/main.rs`
- `tools/awop-ops/src/release.rs`（`2df8e1d`）

## 検証

- 初回WorkerのRust試験1件、模擬ホストの配布・受け渡し通し試験1件、シェル構文検査が通った。
- Coordinatorが旧Node処理と照合し、UTF-8として読めない診断行を受け取った初回Rust版が、有効な記録も拒否することを再現した。この差を修正した後のRust試験が通った。
- 最終Rustと旧Nodeを12条件で照合した。正常と診断行が混ざった場合は成功記録がバイト単位で一致した。欠落・重複・不正記録・識別子不一致は拒否し、既存ファイルを保持した。変更後のシェル構文検査と差分検査が通った。

## Follow-up

実VPS、CIでの配布と受け入れは未確認。
