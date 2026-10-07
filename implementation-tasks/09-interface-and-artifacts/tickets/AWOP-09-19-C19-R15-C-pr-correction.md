# AWOP-09-19-C19-R15-C: control-plane PR指摘修正

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R15、requirements/09-interface-and-artifacts.md 14.3、R6/R10/R14の該当AC
- 対応AC：親の該当指摘修正と実経路回帰
- 依存：AWOP-09-19-C19-R14（DONE）、公開Protocol d79d70e2固定契約
- PR Head Branch：delivery/accepted-local-changes-20261007
- 開始Head：0ae71f32999068aa3f97a2f8a6122a56d56d82af

## 目的

元PRの該当指摘だけを修正し、Coordinatorの受入とCommit/Pushへ引き渡す。

## Write Scope

全作業の実CWDはOwner Sessionから cd dist/r14-pr-integration したlinked worktree。元Session/通常checkoutの追加差分へ書き込まない。ReportはこのGit root相対Path。

- `src/control-server/analysis/initial-analysis.ts`
- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`
- `tests/unit/awop-09-19-c27-initial-analysis-route.test.ts`
- `dist/r14-pr-integration/` の局所生成物。

## 作業

未指定 codeGraphRefresh はconditional spread等でown property自体を省き、false/trueを区別して保持する。readiness初回/再検証とstart側の既存契約を揃える。production-route fixtureのinitialAnalysisTransportへ新reportProgress契約を追従させ、claim/messageの200/204/401経路が503にならないことを確認。製品の依存validation・認証を緩めない。2対象suiteを失敗確認→修正→成功、関連型検査/compile/対象Lint/diff check。全体npm checkとCritical DB Gateは最終Head PR CIの担当。既存成功済みDB27件はDB Source変更がなければ再実行不要。

## 受け入れ条件

- [x] 要件に対応する最小修正と回帰Testが成功し、実差分/Scope/未確認GateをReportへ記録する。
- [x] 認証/安全性/既存データ契約と他作業Sourceを保持する。
- [x] 必要型検査/compile/対象Test/対象Lint（設定ありの場合）/diff check成功。同一Snapshotの成功検証を再実行しない。

## 対象外

WorkerによるCommit/Push/外部送信、Ticket状態/Summary編集、実DB、署名配布、稼働環境再起動、新機能、Scope/Context3変更。

## Coordinator受入

PR用linked worktreeのBranch/開始Headと限定3ファイルを確認。readiness再検証は未指定codeGraphRefreshを省略し、明示false/trueを保持する。production-route fixtureにreportProgressを追加し製品validation/認証を緩めない。attempt01で旧失敗を確認、attempt02の正しいSnapshotで対象2suite10件全成功・skip0、Test compile、web/Test型検査、diff checkを採用。同一3 Sourceの対象Lint成功を再利用。全体checkとCritical DB Gateは親R15で最新PR Head CIを確認する。

## Final acceptance evidence

Control Plane #136: 0750e9ecaf20cee47e5b9b5369475e85482518b9. Latest check and Critical database gates SUCCESS. Other database jobs SKIPPED by workflow conditions. Limited corrections reflected to ordinary/session worktrees; unrelated source preserved.
