# port-runner-slots-and-cli-batch-v5 実行Summary

- Task: port-runner-slots-and-cli-batch-v5
- Worker: slot-2
- Attempt: 45a1685b-3dc2-4b47-b44b-1a26b9e6ef6d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T05:38:51.756Z

## 実行結果

3ファイルの主要な実処理と既存比較を確認した。Rust版のCLI可用性報告送信は対象範囲のソースから対応経路を確認できず、実行枠とOwner CLI構成にも製品経路で未照合の部分が残る。今回、製品実行や再試験はしていない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・既存比較資料の照合: 実施。製品実行、ネットワーク接続、DBアクセス、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【execution-slots-queue.ts：利用者に届く動作】旧版は重いExecutionを同時に1件だけ受け付け、重複はbusy相当で拒否する。Secret Scanは別枠で待機し、終了時に次を開始する。終了受付後は待機中のScanを拒否し、実行中の処理は継続する。軽量処理は別経路で認可される。根拠：旧版 src/execution/execution-slots-queue.ts:665、:690、:710、:744、:781。製品構成は src/runtime/remote-cancel-production-host.ts:803。
- 報告（未検証）: 【実行枠：Rustと既存比較】Rust版 crates/awop-runner/src/execution/slots.rs:25 は重い処理1枠と独立したScan用Semaphoreを持ち、Scan待機・close・permit解放を実装する。製品のTask受領は crates/awop-runner/src/runtime/execution.rs:349 と execution/ingress.rs:426、Finalizerは runtime/execution.rs:183 から重い枠を使う。既存の spec:docs/migrations/rust/2026-11-30-parity/execution-slot-comparisons.tsv:1 はScan上限0〜4、件数0〜7、3種類の終了タイミングについて開始順・結果・重い処理の重複などを一致と記録している。この判定済み条件は再試験していない。
- 報告（未検証）: 【実行枠：ソース上の差と未照合】RustのScanは枠待ち前と取得後に認可する（crates/awop-runner/src/execution/slots.rs:85）。旧版は投入後、枠を得て実行される時点で認可する（src/execution/execution-slots-queue.ts:665、:744）。最小条件は、Scan枠が満杯で新規Scanの認可が最初は拒否され、その後許可される場合で、Rustは待機前に拒否され、旧版は枠取得時の認可結果で決まる。これはソース上の差であり、製品での発生・利用者への影響は未実測。旧版の軽量処理とScan認可証明・世代変化の製品経路、Rustの実製品Artifact Scannerの構成と終了時の共有枠については照合が完了していない。
- 報告（未検証）: 【cli-availability-report.ts：利用者に届く動作】旧版はCODEXとCLAUDE_CODEそれぞれの設定欠落、未インストール、未認証、利用可能、不明を安全な報告へ変換する（src/runtime/cli-adapters/cli-availability-report.ts:146、:166、:221、:280）。起動・再接続時に検査して送信し、5秒ごとにキャッシュ結果を再送試行し、通常の会話後にも報告する（src/runtime/main.ts:732、:747、:762、src/runtime/remote-cancel-production-host.ts:959、:1304）。同一Sessionの同一結果は重複送信せず、Session変更時の古い結果を捨てる（cli-availability-report.ts:323）。
- 報告（未検証）: 【CLI可用性：Rustと既存比較】Rust版は crates/awop-runner/src/cli_adapters/availability.rs:24 で選択Providerのバージョン・認証を検査し、runtime/status.rs:246 のローカルコマンドと cli_adapters/mod.rs:384 の会話前検査から使う。一方、対象の crates/awop-runner/src 内の検索では旧版の cli-availability-report に相当するSession向け報告生成・送信呼出を確認できなかった。したがって、接続済みRunnerでCLI状態をControl Planeへ報告する経路は移植漏れの候補であり、表示への最終影響は範囲外の受信側を確認していないため未確定。既存の runner-provider-inspection.tsv:1 はローカル検査を比較し、実行属性なし・6秒の検査・17KiB出力などの差を記録しているが、Session向け報告の比較ではない。
- 報告（未検証）: 【runner-owner-cli-composition.ts】旧版はCODEX／CLAUDE_CODEと許可されたAdapter optionを検証し、Owner選択から会話Supervisorを構成する（src/runtime/cli-adapters/runner-owner-cli-composition.ts:69、:88、:96、:137）。ローカルの設定・検査は src/runtime/runner-local-control.ts:79、Workflowと初期解析は src/runtime/task-workflow-host.ts:319、src/initial-analysis/semantic-supervisor.ts:118 から利用する。Rust版では runtime/status.rs:246 が選択・検査を、cli_adapters/mod.rs:384 が選択Providerの会話前検査と実行を担う。既存の runner-provider-inspection.tsv:2 は通常成功・不在・認証失敗などの検査結果を比較済みだが、Owner構成の全option、Workflow・初期解析の引数や実行rootの同等性までは、この調査で照合できていない。

## Follow-up

- Rustの実製品Artifact経路でScannerの生成・共有・closeと認可条件を追跡し、待機前認可の差が製品入力で到達可能か確認する。
- CLI可用性報告のRust送信経路と、受信側で未報告が表示・状態に及ぼす影響を許可された範囲で照合する。
- Owner選択からWorkflow・初期解析までのRust呼出元と旧Adapter option・実行rootを照合する。
