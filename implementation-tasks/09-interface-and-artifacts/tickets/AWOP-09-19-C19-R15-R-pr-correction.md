# AWOP-09-19-C19-R15-R: runner PR指摘修正

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R15、requirements/09-interface-and-artifacts.md 14.3、R6/R10/R14の該当AC
- 対応AC：親の該当指摘修正と実経路回帰
- 依存：AWOP-09-19-C19-R14（DONE）、公開Protocol d79d70e2固定契約
- PR Head Branch：delivery/accepted-local-changes-20261007
- 開始Head：65171325b958d7f6846e07d14ddf1af0e9880706

## 目的

元PRの該当指摘だけを修正し、Coordinatorの受入とCommit/Pushへ引き渡す。

## Write Scope

全作業の実CWDはOwner Sessionから cd dist/r14-pr-integration したlinked worktree。元Session/通常checkoutの追加差分へ書き込まない。ReportはこのGit root相対Path。

- `src/initial-analysis/`
- `tests/unit/initial-analysis/`
- `tests/integration/awop-09-19-c26-initial-analysis-git.test.ts`
- `dist/r14-pr-integration/` の局所生成物。

## 作業

Code GraphのCPU処理とprogress Timerが共存する最小境界へ変更する。TypeChecker自体の長い同期処理も考慮し、必要ならNode内蔵worker_threadsを使う。未要求の新機能や外部依存を追加しない。固定blobのみ/コード・tsconfig・plugin非実行/.env除外/上限/edge意味/失敗Reason/Journal/Session fence/cleanupを維持する。実generic-git-analyzer + 実Code Graph経路でevent-loop Timerが進み、解析完了・失敗後に残留worker/timerがない回帰Testを追加する。既存awaitするAnalyzer doubleだけのテストは不可。10秒報告と60秒警告閾値は変更しない。typecheck/runtime+Test compile、静的Graph/Generic Git/進捗/cleanup対象TestとIntegration/diff check。全体CIは最終HeadのRunner CIへ委譲。署名配布不要。

## 受け入れ条件

- [x] 要件に対応する最小修正と回帰Testが成功し、実差分/Scope/未確認GateをReportへ記録する。
- [x] 認証/安全性/既存データ契約と他作業Sourceを保持する。
- [x] 必要型検査/compile/対象Test/対象Lint（設定ありの場合）/diff check成功。同一Snapshotの成功検証を再実行しない。

## 対象外

WorkerによるCommit/Push/外部送信、Ticket状態/Summary編集、実DB、署名配布、稼働環境再起動、新機能、Scope/Context3変更。

## Coordinator受入

PR用linked worktreeの限定4ファイルを確認。Code Graphのparse/TypeCheckerをNode内蔵worker threadへ移し、message前のexit(0を含む)を拒否、exit後に結果を確定しfinallyでterminateする。実Generic Git+実GraphのTimer回帰は旧同期呼出しで失敗、新実装で成功。補助Testで成功/構文失敗のworker exitと解析待機中Timerを検証。typecheck、Test compile、Integration4件、対象Unit/production loop35件成功、diff checkを採用。10秒/60秒閾値・固定blob・Graph意味・失敗Reasonを維持。最終全体Runner CIは親R15で確認する。

## PR反映

Runner #52へCommit 1dec2a8をPush済み。親R15の最終CIとローカル反映Gateは継続中。

## Final acceptance evidence

Runner #52: 1dec2a8bc84591aa9f0568e081cc7ad2b4fdd140. Latest validate SUCCESS. Limited corrections reflected to ordinary/session worktrees; unrelated source preserved.
