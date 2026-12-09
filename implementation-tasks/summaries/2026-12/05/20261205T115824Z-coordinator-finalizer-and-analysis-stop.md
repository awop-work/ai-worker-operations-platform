# Finalizerの再取得と初期解析の停止

- Worker: Coordinator
- Attempt: R1・R7の旧公開経路の照合とmacOSの実プロセス検証
- Outcome: partial
- Execution Repository: runner、control-plane
- Updated At: 2026-12-05T11:58:24Z

## R1 Finalizerの期限切れ割当

Control Planeの旧版 `26d9455` と現行Rustは、新しいセッションから旧実行IDへのGit監査報告を拒否する。旧公開ルート `messages/route.ts@9f8523e6:34–62` はRunnerを認証し、`task-transport.ts@07ac9c20:2194–2197,2222–2236,2306–2314` で実行のセッションと有効Leaseを照合する。旧常駐Runnerの復旧設定は外部操作の観測器を指定していない。旧C2統合試験では観測器を注入していた。[旧Git監査経路の照合](20261205T115205Z-review-r1-legacy-control-plane-recovery-parity-slot-1-attempt-01.md)

Finalizerの配送は別に確認した。旧Control Planeの `runner-finalizer-command-queue.ts@10bb21f1:684–703` は旧セッションに割当済みの行への新セッションの配送を拒否する。旧Runner `84ab9b8` の `finalizer-production-loop.ts@5933da66` と手元のコンパイル済みコードが一致することを確認し、模擬のControl Planeに対して3通りのループを実行した。保存済み結果が受理される場合は続けて取得し、保存済み結果がセッション不一致で拒否される場合は取得せず待機した。結果未保存の場合は取得に進んだ。

旧版では、同じ復元世代の期限切れ割当を新セッションへ再割当する時点で、現在セッションと元の実行の一致を要求しない。現行Rustは割当・新規結果の保存前に、現在セッション、対象実行と有効なSnapshotを照合する。

旧Finalizer・Transport・ファイルJournalを加え、結果未保存の `STARTED` からの再取得を模擬した。同じセッションではGitの読み取りを1回行い、成功結果を `SUCCEEDED` として保存した。新セッションでは読み取り前にJournal照合が失敗し、`SAFE_STOPPED` の送信を試みてJournalは `STARTED` のまま残った。両方でGit操作は再実行しなかった。旧版の新セッションで確認済み結果を復旧できた証拠は得られなかった。旧Control Planeがその停止結果を保存する条件と、現行Rustの割当拒否がタスクに与える差は実DBで未検証。

## R7 初期解析の停止

macOSの `sandbox-exec` で `process-fork` を禁止し、通常どおりの場合と実際の出力を比較した。現行Runnerが使用するGitの読取4操作と、署名済みRunner同梱のTypeScript解析器の5入力で、出力バイト列が一致した。shellとNodeからの子プロセス作成はOSに拒否された。標準入力の途中で止めた試験用Nodeへ終了を要求し、結果出力がなく、プロセスを回収できた。[起動と停止の境界のレビュー](20261205T115521Z-review-r7-native-static-analysis-launch-proof-slot-1-attempt-01.md)

試験はGit読取と固定の解析器を対象とする。通常Runnerでは、制限を適用した起動コマンドから実行対象へ引き継いだことの確認と、引継ぎ途中の失敗時の判定が残る。別経路のGit照合と任意のSupervisorの停止も未確認。macOSのマニュアルは `sandbox-exec` を非推奨としている。現行の停止判定は維持する。

## 変更Path

- RunnerとControl Planeの製品コードは変更していない。
