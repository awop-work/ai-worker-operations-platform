# review-c6-finalizer-handover-and-manual-draft 実行Summary

- Task: review-c6-finalizer-handover-and-manual-draft
- Worker: slot-2
- Attempt: f96cacb3-60bd-478d-9045-01a91cd94eb9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T17:15:34.576Z

## 実行結果

現在の Rust 差分には、期限切れ Finalizer assignment の同一 Runner・新 Session への引継ぎ修正と回帰テストが既にある。旧形式の手動 Draft PR 要求では、提供された Push result の branch の欠落・不一致を Rust が拒否しない一方、発行先は保存済み Push の証明から決まる。実際の Web 呼び出し元は指定読取範囲外のため確認できず、DB テストも実行していない。

## 変更Path

- なし

## 検証

- 固定版 26d945574c212d03804845a25b5774eaf7e9a23f と現行作業ツリーの対象ソースを読み取りで照合: 完了。現行 HEAD は 3dc0c73554354d78095da29ef63d72f339b6bad8 で、評価対象の Rust 修正は未コミット差分を含む。
- PostgreSQL 回帰テスト: 未実行。タスク契約は書込みを伴うテストを禁止している。

## Findings

- 報告（未検証）: 観測・Finalizer: 固定版 26d9455 の src/control-server/runner-transport/finalizer-command-queue-transport.ts:163 では解析済み要求と認証 principal を queue.claim に渡す。src/control-server/persistence/runner-finalizer-command-queue.ts:336, 569-628 では同一 generation の PENDING または期限切れ CLAIMED を候補にし、接続 Session、Repository Binding と scope を確認して assignment を更新する。期限内 CLAIMED は再取得されない。
- 報告（未検証）: 観測・現行 Rust: crates/awop-control-plane/src/runner_finalizer_queue.rs:81-90, 242-263, 298-346 は認証済み接続 Session、実行中 Execution の Runner・現 Session・generation、scope と現在の Snapshot を確認する。未コミット差分は期限切れ CLAIMED の候補条件から旧 assignment の Session 一致を外し、同一 Runner の一致を維持する。再取得後は新 Session と期限を保存し、command payload を変更しない。期限内 assignment は候補外である。
- 報告（未検証）: 観測・最も近い DB 回帰: crates/awop-control-plane/src/runner_finalizer_queue_test.rs:168, 286-346 の ignored テストは、同一 Runner の Execution を新 Session に移して期限前 EMPTY、Snapshot 無効時 PAUSED、復元後 CLAIMED、同一 command と新しい所有 Session・期限、旧 Session の配送拒否を検査する。実行結果は未確認。現行差分について追加の queue 実装修正が必要とは静的には認められない。
- 報告（未検証）: 観測・Draft PR: 固定版 26d9455 の src/control-server/workflow/finalizer/finalizer-push-pr-sequencing-contract.ts:635-695 は要求に含まれる Push result の branch を必須として command.branch と照合する。現行 crates/awop-control-plane/src/browser_finalizer_legacy_start.rs:94-119 は要求内 command.branch を seed.branch と比較するが、要求内 result.branch は比較せず、欠落も拒否しない。
- 報告（未検証）: 影響の区別: crates/awop-control-plane/src/browser_finalizer_start.rs:212-281, 350-376 は保存済み COMMIT と PUSH の command・result・digest・識別子・成功状態・branch・SHA を照合し、Draft PR target.headBranch を検証済み checkpoint の seed.branch から構築する。そのため、要求内 Push result.branch の欠落や不一致だけで別 branch 向け命令を作る経路はこのコード上は見当たらない。ただし旧 API 入力の受理条件には差が残る。
- 報告（未検証）: Web 契約の未解決事項: crates/awop-control-plane/src/browser_finalizer_start.rs:74-84 の現行非 legacy 入力は operation と expectedVersion の2項目だけを受け付け、crates/awop-control-plane/src/runner_finalizer_queue_test.rs:435-465 の擬似 Browser 呼出しもその形式である。これは実際の awop-web 呼び出し元の証拠ではない。awop-web は指定 read_scope 外なので、通常の Web が実際に disputed field を送るかは未確認。
- 報告（未検証）: 提案: 旧形式の受理条件を揃える必要がある場合、crates/awop-control-plane/src/browser_finalizer_legacy_start.rs:94-119 で DRAFT_PR の提供 result.branch を必須とし、提供 command.branch および seed.branch と一致させる。回帰追加先は crates/awop-control-plane/src/runner_finalizer_queue_test.rs の手動 Finalizer DB 試験が近い。既存の認可、保存済み証明と停止条件を維持する。
- 報告（未検証）: 提案・単一の使い捨て PostgreSQL 実行: 同一の専用 PostgreSQL インスタンス上に、既存テストが要求する awop_cp_finalizer_reclaim と awop_cp_finalizer_manual の独立した fixture DB を用意する。前者で既存の引継ぎテストを実行し、後者で保存済みの正しい COMMIT／PUSH を固定した上、旧形式 Draft PR の一致・欠落・不一致をそれぞれ独立した操作 ID で送る。一致だけを受理し、欠落・不一致では新規 command が増えないことを検査する。正常 command の headBranch と保存済み PUSH の branch が一致することも確認する。模擬 HTTP と保存行の検査に限定し、Runner の実 Git やリモート操作は行わない。
- 報告（未検証）: 要件根拠: spec の requirements/04-workflow.md:174-180 と requirements/09-interface-and-artifacts.md:77-79 は、手動操作にも既存の認可、Snapshot 照合、順序、安全停止を要求する。

## Follow-up

- 実際の Web 呼出し契約を確定するには、awop-web の該当呼出し元を read_scope に追加するか、そのソースを提示する必要がある。
- 提案した DB 回帰の実測には、書込みを伴う専用の使い捨て PostgreSQL 検証を別途許可する必要がある。
