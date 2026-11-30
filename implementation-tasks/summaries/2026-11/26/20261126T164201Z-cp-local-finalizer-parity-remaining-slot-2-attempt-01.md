# cp-local-finalizer-parity-remaining 実行Summary

- Task: cp-local-finalizer-parity-remaining
- Worker: slot-2
- Attempt: 2d4d5af9-7ce5-462d-9ff1-09648bcfa610
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T16:42:01.692Z

## 実行結果

指定された範囲を旧版コミット 26d945574c212d03804845a25b5774eaf7e9a23f と比較したが、公開入口から到達できる未移植分岐を、具体的な入力・DB状態・期待結果まで確定できなかった。ファイルの変更やサービス・DBへの接続は行っていない。

## 変更Path

- なし

## 検証

- git show 26d945574c212d03804845a25b5774eaf7e9a23f:src/control-server/persistence/runner-finalizer-command-queue.ts: 旧版の claim、delivery、continuation 分岐を読み取り確認した。
- 指定された Rust ファイル、旧 Runner transport、関連テスト、requirements/09-interface-and-artifacts.md の読み取り: 静的に比較した。テストや実DBでの再現は行っていない。

## Findings

- 報告（未検証）: 観測事実: claim の候補選択は異なる。旧版の src/control-server/persistence/runner-finalizer-command-queue.ts:569 は同一 generation の候補を作成順に最大50件取得してから Binding と Scope を判定する。一方、crates/awop-control-plane/src/runner_finalizer_queue.rs:284 は取得時に execution の Runner・Session で絞る。この差が拘束条件を満たす旧製品入口から到達可能な未移植分岐かは、公開入口の認可・状態生成経路を確認できず未確定。
- 報告（未検証）: 観測事実: delivery の成功結果に対する continuation は、旧版では保存または重複受付後に dispatchContinuation を呼び、SUCCEEDED の場合に処理する。Rust は crates/awop-control-plane/src/runner_finalizer_queue.rs:469 以降で ACCEPTED または DUPLICATE かつ SUCCEEDED の場合に recovery を呼ぶ。呼び出し先は指定された read_scope 外のため、その処理内容の同等性は未確認。
- 報告（未検証）: 未確認: Browser Finalizer POST と Runner Finalizer POST の実際のルーティング・実装、および messages が委譲する Rust モジュールは、指定された read_scope に含まれていない。したがって公開入口から DB mutation までの照合や、最小再現の成立は確認できていない。Binding 拒否と Snapshot を偽装した内部 fixture は指摘に含めていない。

## Follow-up

- 比較を完了するには、Browser／Runner Finalizer の旧・Rust の公開ルートと、runner_task_liveness.rs および Finalizer recovery が委譲する Rust モジュールを read_scope に追加してほしい。
