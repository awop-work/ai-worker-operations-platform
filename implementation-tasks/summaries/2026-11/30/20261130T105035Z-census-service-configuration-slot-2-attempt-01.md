# census-service-configuration 実行Summary

- Task: census-service-configuration
- Worker: slot-2
- Attempt: e2ee2bee-ff0a-412b-9227-53c6b9de50e6
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:50:35.711Z

## 実行結果

81a55d6 の TypeScript と Rust の設定を静的に比較した。Safety の環境変数名は一致するが、起動直後の処理、ローカルでの有効化、接続容量、設定検証に差がある。自動分析の標準ポーリング間隔とページサイズは一致する。

## 変更Path

- なし

## 検証

- git show / git grep 81a55d6 -- 指定された read scope: 対象コミットのソースを静的に確認。テスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 【確認した事実】両実装は AWOP_LIVENESS_CONCURRENCY、AWOP_LIVENESS_BATCH_SIZE、AWOP_CANCEL_CONCURRENCY、AWOP_CANCEL_BATCH_SIZE、AWOP_RESULT_CONCURRENCY、AWOP_RESULT_BATCH_SIZE、AWOP_SAFETY_POLL_INTERVAL_MS を使用する。production TS と Rust service は7項目すべてを必須とし、正の整数かつ 2,147,483,647 以下に制限する。TS はさらに各 batchSize >= concurrency を要求するが、Rust はこの関係を検証しない。参照: src/auth/server-production-runtime.ts:570、src/auth/server-runtime-owner.ts:124、crates/awop-control-plane/src/runtime.rs:27。
- 報告（未検証）: 【確認した事実】staging の設定例は liveness が concurrency 2／batch 50、cancel が 2／10、result が 2／20、共通 poll 100 ms。これらは環境設定例であり、production/service で設定が欠けた場合のコード上の fallback ではない。参照: deployment/staging/env/control-plane.env.example:13、src/auth/server-production-runtime.ts:592、crates/awop-control-plane/src/runtime.rs:27。
- 報告（未検証）: 【確認した事実】TS の非 production は7項目がすべて未設定なら safety worker を起動しない。一部でも設定すれば全項目を要求し、3 lane を起動する。Rust local preview は AWOP_LOCAL_SAFETY_LIVENESS=1 で liveness、AWOP_LOCAL_SAFETY_REPORTS=1 で cancel と result を起動し、どちらも未指定または 0 なら停止する。有効化には Runner credential 設定が必要。7項目がすべて未設定の場合の Rust fallback は liveness 1／50、cancel 1／10、result 1／20、poll 5 秒。一部指定の場合は全項目が必要。参照: src/auth/server-production-runtime.ts:592、src/auth/server-runtime-owner.ts:647、crates/awop-control-plane/src/main.rs:100、crates/awop-control-plane/src/main.rs:439、crates/awop-control-plane/src/runtime.rs:40、crates/awop-control-plane/src/lease_expiry_worker.rs:27、crates/awop-control-plane/src/cancel_safety_outbox.rs:196、crates/awop-control-plane/src/runner_result_safety.rs:348。
- 報告（未検証）: 【具体的な運用上の差】TS の safety worker は起動時に直ちに backlog を処理するが、Rust の cancel と result は最初の poll 間隔が過ぎるまで待つ。したがって再起動後の未処理 cancel／result の回復開始が設定された poll 間隔だけ遅れる。参照: src/auth/server-runtime-owner.ts:225、crates/awop-control-plane/src/cancel_safety_outbox.rs:212、crates/awop-control-plane/src/runner_result_safety.rs:364。
- 報告（未検証）: 【具体的な運用上の差】TS は lane ごとの concurrency まで処理を並行化する。Rust も各 concurrency を worker に渡すが、各 safety DB pool は最大2接続に固定されるため、3以上を設定しても DB を使う処理の同時実行は接続待ちに制約される。cancel pool は別の recovery worker とも共有される。参照: src/auth/server-runtime-owner.ts:176、crates/awop-control-plane/src/runtime.rs:79、crates/awop-control-plane/src/db.rs:20、crates/awop-control-plane/src/main.rs:290。
- 報告（未検証）: 【確認した事実】自動初期分析は TS の productionInitialAnalysis と enabled Runner transport が揃うと起動し、owner は pollIntervalMs を渡さないため 5 秒、ページ20件を使用する。Rust service は自動起動し、local preview では AWOP_LOCAL_AUTOMATIC_ANALYSIS=1 と Runner credential が必要で、固定5秒・20件。TS の分析コンポーネントにはプログラム上の pollIntervalMs オプションがあるが、この production owner に対応する環境変数は確認できず、Rust に同名の運用設定が失われたとは判断できない。参照: src/auth/server-runtime-owner.ts:494、src/auth/server-runtime-owner.ts:690、src/control-server/analysis/automatic-initial-analysis.ts:19、src/control-server/analysis/automatic-initial-analysis.ts:183、crates/awop-control-plane/src/main.rs:100、crates/awop-control-plane/src/automatic_analysis.rs:17。

## Follow-up

- なし
