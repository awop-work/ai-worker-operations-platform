# AWOP-09-19-C19-R6-P: 初期分析の進捗報告Protocol

- 状態：DONE
- 所有Repository：awop-protocol
- 優先度：P1
- 見積もり：0.8人日
- 対応要件：親 [AWOP-09-19-C19-R6](./AWOP-09-19-C19-R6-initial-analysis-progress.md) の利用者依頼・設計・受け入れ条件
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C25（DONE）、親R6の設計レビュー（2026-10-06承認済み）
- Group Branch：coordination/initial-analysis-progress-20261006

## 目的

初期分析Bindingに対応する安全な進捗報告と再送Identityを共有Contractで定義する。

## Write Scope

- `runner-api/initial-analysis-transport.ts`
- `runner-api/index.ts`
- `tests/initial-analysis-progress.test.ts`

## 対象

- [x] 親R6の設計レビュー後、上記Scopeで実装・局所検証を行う。
- [x] 設計時点のScope案。実Dispatch前にSourceと接続先を照合し、必要な追加PathだけをCoordinatorが予約する。

## 対象外

- 親R6の対象外をすべて引き継ぐ。別Repository、共有要件、正式TicketとSummaryをWorkerが編集しない。
- 外部接続、秘密値取得・出力、開発DB変更、Commit・Push・Merge・Deploy、実分析の再開始。
- 現在の未Commit変更の上書きや破棄。

## 受け入れ条件

- [x] 開始・Repository確認・解析・結果送信・失敗の報告を区別し、Binding／Runner／Session／Generation／単調な報告順序を必須にする。
- [x] Protocol parserは不正値、未知状態、自由記述エラーやRaw Log等の余計なフィールドを拒否する。
- [x] 既存Command／Result／DraftのContractを破壊せず、報告再送のIdentityを固定する。

## 検証

- [x] Protocol型検査・Buildと進捗parserの正常／不正値Testを実行する。
- [x] git diff --checkを確認し、実行したCommandと未確認の境界をReportで返す。

## 実装メモ

## 実装計画

公開Interfaceは `RunnerInitialAnalysisProgressReport`、`parseRunnerInitialAnalysisProgressReport(value: unknown): RunnerInitialAnalysisProgressReport`、`RUNNER_INITIAL_ANALYSIS_PROGRESS_ENDPOINT` とする。Endpointは `/api/runner/v1/initial-analysis/progress`。必須Fieldはversion=1、projectId、repositoryId、analysisBindingId、runnerId、sessionId、restoreGeneration、sequence、phase。phaseはRESOLVING／ANALYZING／PUBLISHING／FAILED。FAILEDだけ既存RunnerInitialAnalysisSafeStopReasonCodeのreasonCodeを必須にし、他のphaseでは拒否する。sequenceは0以上の安全な整数。時刻は報告Payloadに含めずControl Planeの受領時刻を使う。

- [x] tests/initial-analysis-progress.test.tsへ正常4phase、不正Identity／sequence／未知phase、FAILEDのreason不足と不正reason、余計なRaw Log Fieldを拒否するTestを先に追加する。
- [x] `node --test --experimental-strip-types tests/initial-analysis-progress.test.ts`で未実装による失敗を確認する。
- [x] 既存のIdentity parserと安全なReason Codeを使い、初期分析Transportファイルへ上記型・parser・定数を追加しrunner-api/index.tsからexportする。
- [x] `npm run typecheck`と`npm run build`後、上記対象Testを再実行し成功を確認する。生成物はCommitしない。
- [x] 後続C／Rへ型・Field・Endpoint・再送規則を引き渡す。公開依存更新・Pushは行わない。

## 共通制約

親R6を設計の正本とする。設計レビューと先行Contract確認前にはREADYへ変更しない。既存差分を基準入力として把握し、Scopeに含まれる他者変更との競合を解消してから編集する。新しい手書きSource・TestはTypeScript／TSXとする。

## Coordinator受入Evidence

2026-10-06: 型・厳密parser・既存export経路と再送比較を確認。定期報告では同phaseのsequence増加を受理し、同sequence異内容と古い報告を拒否する。Worker attempt 2の型検査・Build・対象4Test・差分検査を確認。attempt 1の全121Test成功も確認済み。既存CommandとResultは保持。配布は行わず、公開Packageの既存dist成果物整理は今回の対象外。新規Contractは既存Transport内にまとまり、余計なLayerと不要な旧経路はない。
