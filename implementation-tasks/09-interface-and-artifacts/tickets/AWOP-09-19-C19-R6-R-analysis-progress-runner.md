# AWOP-09-19-C19-R6-R: 初期分析Runnerの段階・定期報告

- 状態：DONE
- 所有Repository：awop-runner
- 優先度：P1
- 見積もり：1.5人日
- 対応要件：親 [AWOP-09-19-C19-R6](./AWOP-09-19-C19-R6-initial-analysis-progress.md) の利用者依頼・設計・受け入れ条件
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C19-R6-P
- Group Branch：coordination/initial-analysis-progress-20261006

## 目的

初期分析の実処理に対応する開始・段階・定期報告・安全停止をControl Planeへ届ける。

## Write Scope

- `src/initial-analysis/runner.ts`
- `src/initial-analysis/generic-git-analyzer.ts`
- `src/runtime/initial-analysis-production-loop.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/transport/task-transport-http.ts`
- `tests/unit/initial-analysis/runner.test.ts`
- `tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts`
- `tests/integration/awop-09-19-c26-initial-analysis-git.test.ts`

## 対象

- [x] 親R6の設計レビュー後、上記Scopeで実装・局所検証を行う。
- [x] 設計時点のScope案。実Dispatch前にSourceと接続先を照合し、必要な追加PathだけをCoordinatorが予約する。

## 対象外

- 親R6の対象外をすべて引き継ぐ。別Repository、共有要件、正式TicketとSummaryをWorkerが編集しない。
- 外部接続、秘密値取得・出力、開発DB変更、Commit・Push・Merge・Deploy、実分析の再開始。
- 現在の未Commit変更の上書きや破棄。

## 受け入れ条件

- [x] 受付だけで解析中を報告せず、実処理の開始とRepository確認・解析・結果送信を報告する。
- [x] 10秒間隔を目安に処理中報告し、同期処理や通信失敗でも報告ループの停止・無制限増殖・解析の二重実行を避ける。
- [x] 報告再送は同一Identityを保ち、Session／Generationが変わった場合は旧Bindingの報告を安全停止する。
- [x] 既存のDraft生成と最終送信を保持し、安全なReason Codeだけを報告する。Browser離脱を解析取消として扱わない。

## 検証

- [x] 型検査・Buildと開始／進行／送信／失敗／再送／Session変更の対象Testを実行する。
- [x] 遅いAnalyzerの定期報告と終了後cleanupを検証する。実Runnerの起動・再解析・配布は行わない。
- [x] git diff --checkを確認し、実行したCommandと未確認の境界をReportで返す。

## 実装メモ

CoordinatorがProtocolの局所Build成果を作業先node_modulesへ反映済みで、公開SHAやlockfileは変更しない。ネットワークInstallは行わない。既存差分はCLI readiness修正を含むため、現在の実差分を基準に保持する。

## 実装計画

Pの `RunnerInitialAnalysisProgressReport` を同じBindingで送る。既存HTTP Clientへ `reportInitialAnalysisProgress(report): Promise<void>` を追加し、既存Installed HostからInitialAnalysisRunnerへ接続する。新しいProcess、独立Transportや永続Task状態を作らない。

- [x] 開始前には報告しないこと、RESOLVING→ANALYZING→PUBLISHING、10秒の定期報告、失敗Reason Code、同一再送、Session変更、終了後Timer cleanupを既存InitialAnalysisRunner Testへ追加して失敗を確認する。
- [x] Journalの同一操作・重複実行の契約を保ち、開始後の段階を報告する。進捗の通信失敗だけでAnalyzerやDraftを再実行せず、同一sequence・内容で再送する。
- [x] Generic Analyzerの同期処理では段階の境界で報告し、長い構成処理中もEvent Loopへ制御を返せる最小変更で10秒報告を成立させる。追加依存や解析能力変更はしない。
- [x] Installer compositionとHTTP transportを接続し、既存の安全停止Resultは維持する。FAILEDの自由記述文は送らない。
- [x] package.jsonの正規型検査・Buildと対象Testを実行する。基準にあるCLI readinessの未Commit差分を保持し、Reportで今回の差分を区別する。

## 共通制約

親R6を設計の正本とする。設計レビューと先行Contract確認前にはREADYへ変更しない。既存差分を基準入力として把握し、Scopeに含まれる他者変更との競合を解消してから編集する。新しい手書きSource・TestはTypeScript／TSXとする。

## Coordinator受入Evidence

2026-10-06: Worker attempt 1の型検査・Test compile・対象44Test（失敗/skip/取消0）・Nativeを含むBuild・差分検査を確認。Journal callback内の開始、段階報告、10秒Timer、同一sequence再送、送信数の抑制、Session／Generationのfenceとcleanupを実差分から確認した。Generic Gitを非同期化し、構成処理中もEvent Loopを返す。独立した読み取り専用レビューに重大な指摘なし。対象外の既存9fileの差分は開始時のpatchと完全一致、共有Hostの既存CLI readiness変更も保持。既存Draft再送とResult／Journalを保持し、不要になった同期Git経路を置換済み。ローカルProtocol Buildによる検証であり、公開固定SHAの更新・配布と実Runner起動は対象外。Cの失敗後Projection修正と最終往復Evidenceは親に保持。
