# review-artifact-cleanup-normal-states-dec02 実行Summary

- Task: review-artifact-cleanup-normal-states-dec02
- Worker: slot-2
- Attempt: 18179a93-3f0e-410d-b0f7-3cebb1353ba1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:42:02.013Z

## 実行結果

固定コミットの回収処理を静的に比較した。5状態の選択条件とメタデータ存在時の処理を特定したが、旧製品の通常ワーカーから回収処理への接続は指定された読取範囲内で確認できず、5状態すべての実行比較も確認できていない。

## 変更Path

- なし

## 検証

- git show 26d9455 および git show 81a55d6 による指定範囲のソース確認: 両コミットが存在することを確認し、対象処理を静的に照合した。実行試験は行っていない。

## Findings

- 報告（未検証）: 観測事実：旧26d9455の recoverPendingCleanup はプロジェクト単位で STAGING・PENDING・DELETE_FAILED を一覧化し、COMMITTED・COMPLETED は選択しない。STAGING は retryAt を問わず処理し、残り2状態は retryAt が存在して走査時刻以下の場合に処理する。failureReason による絞り込みはない。根拠：src/control-server/persistence/artifact-lifecycle/recovery.ts:44、:514。
- 報告（未検証）: 観測事実：Rust 81a55d6 は STAGING を scheduled_at から1分以上経過後に選ぶ。PENDING・DELETE_FAILED は retry_at がDBの文開始時刻以下で、failure_reason が COMPENSATION_DELETE_FAILED または VOLUME_DELETE_FAILED の場合に選ぶ。PENDING に限り failure_reason が NULL の場合も選ぶ。COMMITTED・COMPLETED は選ばない。現行 restore generation、存在する Project、Project削除回収中ではないことも必要で、1バッチ最大16件、15秒間隔の走査である。根拠：crates/awop-control-plane/src/artifact_recovery.rs:12、:51、:271。
- 報告（未検証）: 観測事実：STAGING に対応するメタデータが存在すると、旧版は同じ Project と Artifact の有効なメタデータを確認して COMMITTED にする。Rust は Project、generation、kind、digest、size、creator、作成日時まで一致する場合に限り COMMITTED にする。不一致のメタデータが存在する場合、Rust は状態を変更せず戻る。旧版の根拠：src/control-server/persistence/artifact-lifecycle/staging.ts:223。Rustの根拠：crates/awop-control-plane/src/artifact_recovery.rs:110。
- 報告（未検証）: 観測事実：期日到来済み PENDING または DELETE_FAILED にメタデータが存在する場合、旧版は PENDING を経由して DELETE_FAILED・COMMITTED_ARTIFACT_METADATA_PRESENT とし、次回 retryAt を1日後に設定する。後の走査でも failureReason を理由に除外しない。Rust は選択条件を満たした行であっても、メタデータが存在すれば一致・不一致にかかわらず状態変更せず戻る。そのため同じ条件のまま後続走査で再選択され得る。根拠：旧 recovery.ts:223、:333、:422、:514、および artifact-repository-input-contract.ts:99；Rust artifact_recovery.rs:12、:130。
- 報告（未検証）: 観測事実：メタデータがない場合、旧版は STAGING または期日到来済みの再試行行を PENDING にした後、同じ処理呼出し内で本文を確認・削除して COMPLETED にするか、失敗時 DELETE_FAILED にして1日後を設定する。Rust は STAGING・DELETE_FAILED をまず PENDING に変更してトランザクションを確定し、後続走査で PENDING の本文削除を試みる。成功は COMPLETED、失敗は DELETE_FAILED で24時間後に再試行する。根拠：旧 recovery.ts:357、:389、:455、:492；Rust artifact_recovery.rs:145、:164。
- 報告（未検証）: 既存実測の範囲：指定された docs/migrations/rust/2026-11-30-parity/database-operation-audit.md の Artifact 登録ロールバック比較は、旧版が応答前に本文を削除し、Rust が STAGING と本文を残した後、復旧走査で削除したと報告している。この記述は5状態、各 failureReason、メタデータ一致・不一致の全組合せを実測した証拠ではない。

## Follow-up

- 旧製品で通常ワーカーが recoverPendingCleanup を起動する経路とその走査条件を確定するには、許可された範囲内で接続元の追加証拠を提示するか、必要なソースへの読取範囲を指定してほしい。
- 実行照合では、STAGING の1分境界、retryAt の過去・同時・未来・NULL、各 failureReason、メタデータの一致・不一致・不存在、後続走査時の状態を同一条件で比較する必要がある。今回は環境作成や実行を行っていない。
