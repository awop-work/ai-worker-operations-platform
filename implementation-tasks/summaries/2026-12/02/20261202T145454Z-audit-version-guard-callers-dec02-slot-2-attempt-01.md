# audit-version-guard-callers-dec02 実行Summary

- Task: audit-version-guard-callers-dec02
- Worker: slot-2
- Attempt: 54d9d1c7-ab7a-4e27-b573-4d29471da93c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:54:54.629Z

## 実行結果

固定版 26d9455 → 81a55d6 の旧呼出し10箇所を特定し、Baseline Draft、Membership、Repository Runner Binding、Request の対応SQLを部分照合した。全通常到達経路と公開応答の照合は未完了のため、移植全体の一致・不一致は判定できない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両固定コミットを確認。製品原典は git show / git grep で読み取り専用で確認した。
- git grep 'updateWithExpectedVersion(' 26d9455 -- src: 製品呼出し10箇所と関数定義を特定。保存済み conditional-update-inputs.tsv の45条件は再実行していない。

## Findings

- 報告（未検証）: 共通契約：旧 src/control-server/persistence/version-guard.ts:6,94 の公開値 VERSION_GUARD_CONFLICT_CODE は VERSION_CONFLICT。関数は非負の安全整数を要求し、where.version=expectedVersion、data.version increment 1、既定で updatedAt を設定する。0行は一律 conflict、1行は更新成功、その他の件数は例外。Rust に同名の共通関数が必要かは未判断で、各呼出しの実効条件を照合する必要がある。
- 報告（未検証）: 1. Baseline Draft：旧 src/control-server/persistence/baseline-draft-repository-transaction.ts:188 は baselineDraft を projectId・draftId・期待status・prepared.expectedVersion で更新し、版+1、依存時計の now を updatedAt とし、0行を failVersion とする。Rust crates/awop-control-plane/src/baseline_draft_edit.rs:277,299,340,348 は project と draft を FOR UPDATE、入力 expectedVersion を照合し、同じ識別子・version・status 条件で版+1、DB時計を設定し、0行を VersionConflict とする。SQLの主要条件は確認済み。公開応答と全操作の到達経路は未確認。
- 報告（未検証）: 2. Membership role：旧 src/control-server/persistence/membership-repository.ts:772 は ACTIVE の membership を prepared.expectedVersion で更新、版+1、context.createdAt を更新日時とし、0行を membership conflict とする。Rust crates/awop-control-plane/src/browser_member_removal.rs:370,379,429,442 は ACTIVE かつ left_at IS NULL の行を FOR UPDATE し expected と比較、checked_add した版とDB時計を設定する。UPDATE 自体には版条件も件数検査もないが、先行する行ロックと比較がある。全呼出経路および公開応答は未確認。
- 報告（未検証）: 3. Membership leave：旧 src/control-server/persistence/membership-repository.ts:925 は ACTIVE と prepared.expectedVersion を条件に LEFT、版+1、context.createdAt を leftAt と updatedAt に設定し、0行を conflict とする。Rust crates/awop-control-plane/src/browser_member_removal.rs:277,296,316,197 は serializable transaction、対象行の FOR UPDATE、expectedParticipantVersion の比較後、ACTIVE・left_at IS NULL・version 条件で版+1、同一時刻を設定し、0行を Rejection::Version とする。ほかの leave 経路と公開応答は未確認。
- 報告（未検証）: 4. Project provider permission authorize：旧 src/control-server/persistence/provider-permission-repository.ts:916,921 は既存 projectProviderPermission の現在版と prepared.expectedVersion を照合して条件更新する。Rust 81a55d6 の crates/awop-control-plane/src 全体で provider_permission / provider_account_permission を検索した結果、該当テーブル名は project_deletion.rs:472-473 の削除対象としてのみ見つかった。対応する通常更新処理・SQLの不在を確定するには、命名の異なる経路と公開入口の追加調査が必要。
- 報告（未検証）: 5. Runner owner provider permission authorize：旧 src/control-server/persistence/provider-permission-repository.ts:993,998 は既存 runnerProviderAccountPermission の現在版と prepared.expectedVersion を照合して条件更新する。Rust 側は上記検索で対応更新を発見できず、処理自体の不在は未確定。
- 報告（未検証）: 6. Project provider permission revoke：旧 src/control-server/persistence/provider-permission-repository.ts:1042,1048 は ALLOWED と expectedVersion を確認して projectProviderPermission を更新する。Rust 側は上記検索で対応更新を発見できず、処理自体の不在は未確定。
- 報告（未検証）: 7. Runner owner provider permission revoke：旧 src/control-server/persistence/provider-permission-repository.ts:1092,1098 は ALLOWED と expectedVersion を確認して runnerProviderAccountPermission を更新する。Rust 側は上記検索で対応更新を発見できず、処理自体の不在は未確定。4〜7の旧側の最終応答、全SQL条件・日時と Rust の公開入口は未照合。
- 報告（未検証）: 8. Repository Runner Binding authorize：旧 src/control-server/persistence/repository-runner-binding.ts:731,735 は identity.expectedVersion と現在status、project・repository・runner を条件に更新する。Rust crates/awop-control-plane/src/browser_runner_bindings.rs:307,324,368,373 は入力版を使い serializable transaction 内で同じ識別子と版を条件に版+1、Utc::now を設定、0行を Conflict とする。ただし authorize の SQL は旧側の current.status と等しいことを明示条件にしない。先行読取と競合時の実効動作、公開応答は未確認。
- 報告（未検証）: 9. Repository Runner Binding revoke：旧 src/control-server/persistence/repository-runner-binding.ts:805 は同じ識別子、ALLOWED、入力版で更新する。Rust crates/awop-control-plane/src/browser_runner_bindings.rs:307,319,373 は入力版必須、識別子・版・ALLOWED 条件、版+1、Utc::now、0行 Conflict。serializable transaction は確認済み。明示的な行ロックと公開応答は未確認。
- 報告（未検証）: 10. Request transition：旧 src/control-server/persistence/request-repository.ts:418 は projectId・requestId・現在storage status・withdrawnAt null・prepared.expectedVersion を条件に版+1、prepared.updatedAt を設定し、0行を conflict とする。Rust crates/awop-control-plane/src/request_mutations.rs:174,190,205 は project と対象 request を FOR UPDATE、入力 expectedVersion を比較し、project・request・version・withdrawn_at IS NULL で版+1、statement_timestamp を設定、0行を VersionConflict とする。SQLに旧の status 条件はないが、先行読取・行ロックがある。この Rust 経路は withdraw／clarifying の範囲で確認したもので、旧の全 transition および公開応答は未照合。

## Follow-up

- 残りの通常到達経路、各公開応答、provider permission 更新処理の有無、旧側の全日時・0行処理を固定版の原典から確認する必要がある。
- 認可・ロック・transaction 境界と旧 Request 全 transition の対応を追い、SQL条件の表面的な差が実効上の差になるか判定する必要がある。
