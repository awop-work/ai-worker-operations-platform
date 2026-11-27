# cp-c6-remaining-review 実行Summary

- Task: cp-c6-remaining-review
- Worker: slot-1
- Attempt: c9dd6965-39bb-43dd-8002-babe72d7bb9b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T11:17:11.116Z

## 実行結果

指定範囲の現行 Rust と作業ツリー内の旧 TypeScript を比較し、旧 Task API の受付に関する差を確認した。固定旧ソースの revision は契約に指定されておらず、作業ツリー内の TypeScript がその固定版と一致するか確認できないため、網羅的な移植判定は未完了。

## 変更Path

- なし

## 検証

- 指定された読み取り範囲のソースと integration fixture の静的照合: 実施。テストや実サービス接続は行っていない。

## Findings

- 報告（未検証）: 受付・DB差: 旧 Task POST は commandInput を操作別の閉じたフィールド集合で検証し、未知フィールドがあれば input invalid として 400 を返す（src/control-server/workflow/finalizer/finalizer-settings-execution.ts:279、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:255）。Rust の legacy Input は外側のキーだけを制限し、commandInput の未知フィールドを拒否せず（crates/awop-control-plane/src/browser_finalizer_legacy_start.rs:15）、他の条件が満たされれば PENDING コマンドを保存する（crates/awop-control-plane/src/browser_finalizer_start.rs:360）。旧ルートを呼ぶ有効な COMMIT fixture に未知フィールドを一つ追加し、旧 400・行なしと Rust 409 UNKNOWN・PENDING 行ありを比較できる。旧側の操作別入力例は tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:878。
- 報告（未検証）: 受付差: 旧実装は commandInput.projectSettings を互換用として受け付け、その内容を使わず DB の設定に置き換える（src/control-server/workflow/finalizer/finalizer-settings-execution.ts:279）。Rust は supplied projectSettings.projectId が存在して対象 Project と異なる場合に safe stop する（crates/awop-control-plane/src/browser_finalizer_legacy_start.rs:52）。それ以外が有効な旧 Task POST でこの値だけを変更すると、旧側は処理を継続し、Rust は 409 でキューを作らない。DB 設定と入力値を分けた局所 fixture で確認できる。
- 報告（未検証）: 未確定候補: 旧 PUSH／DRAFT_PR 契約は predecessor の別フィールド形式や生の結果を扱う分岐を持つ（src/control-server/workflow/finalizer/finalizer-push-pr-sequencing-contract.ts:447、:493）。Rust legacy 受付は commit または push の入れ子を参照し、結果の contentMatches を要求する（crates/awop-control-plane/src/browser_finalizer_legacy_start.rs:78）。指定範囲でその形式を旧 API に実際に渡す呼び出しは確認できなかったため、欠陥としては確定しない。
- 報告（未検証）: 取得・結果報告・保留復旧: Rust に claim、delivery、pending recovery の実装は存在する（crates/awop-control-plane/src/runner_finalizer_queue.rs:236、:402、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:460）。旧 queue の永続化実装は指定 read scope 外であり、固定旧版も識別できないため、結果と DB mutation の完全な同等性は判定できていない。

## Follow-up

- 固定旧ソースの revision と、claim・delivery・保留復旧の旧永続化実装を含む読み取り範囲を指定してほしい。
