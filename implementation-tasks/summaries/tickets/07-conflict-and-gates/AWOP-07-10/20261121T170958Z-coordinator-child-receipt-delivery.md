# AWOP-07-10 子タスク受領修正の取り込み

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-21T17:51:19Z

## 実行結果

承認済みの[親子受領修正](20261121T062513Z-coordinator-waiting-fence-validation.md)を、軽量化PRを取り込んだ `develop` の `d6d03da` へ適用した。差分は検証済みの3ファイルと一致する。製品修正を `07efc69` として別PRにし、通常CIの成功後に `develop` へ `2409eb5` としてSquashマージした。 [#169](https://github.com/awop-work/awop-control-plane/pull/169)

製品修正入りの `develop` を #160 の作業ブランチに取り込んだ。更新後は `0f46e73` で、`develop` との差分は手動DBビルドとテストの6ファイル。通常CIと手動DB CIの成功後に `26d9455` としてSquashマージした。マージ後の `develop` は両CIが成功したツリーと一致した。 [#160](https://github.com/awop-work/awop-control-plane/pull/160)

## 変更Path

- `src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts`
- `tests/integration/awop-07-10-production/child-task-replan.test.ts`

## 検証

- ローカルの使い捨てPostgreSQLで、子タスク再計画、受領、重複競合、並行受領、WAITINGの6スイート37件が成功。失敗・skipは0件。旧基準で39件だったうち並行受領の2件は、基準に入った #164 で既存ケースに統合されている。
- `npm run typecheck:control-plane-tests`、対象3ファイルのESLint、`git diff --check` は成功。
- #169の通常チェックとCritical DBが成功。 [#169のCI](https://github.com/awop-work/awop-control-plane/actions/runs/44928525614)
- 更新後 #160 の通常チェックとCritical DBが成功。同じコミットで1回起動した手動DB CIも全ジョブが成功した。Foundationは40件、Workflowは53件、Productは78件成功で失敗・skip 0。Request Intakeも成功した。 [通常CI](https://github.com/awop-work/awop-control-plane/actions/runs/44929772555)・[手動DB CI](https://github.com/awop-work/awop-control-plane/actions/runs/44930312306)

## Findings

- Product DBで親の予約範囲を使う正規の子タスクの受領が成功し、無関係なタスク、Lease保持中の候補、担当者の回答待ちに対する拒否も確認した。

## Follow-up

- なし。
