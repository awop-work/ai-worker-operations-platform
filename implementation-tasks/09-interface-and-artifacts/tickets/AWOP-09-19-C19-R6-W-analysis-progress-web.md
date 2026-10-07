# AWOP-09-19-C19-R6-W: 初期分析の段階と最終報告の画面表示

- 状態：DONE
- 所有Repository：awop-web
- 優先度：P1
- 見積もり：1.2人日
- 対応要件：親 [AWOP-09-19-C19-R6](./AWOP-09-19-C19-R6-initial-analysis-progress.md) の利用者依頼・設計・受け入れ条件
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C19-R6-C（Browser読取契約固定後）
- Group Branch：coordination/initial-analysis-progress-20261006

## 目的

同じRepositoryの初期分析について受付・解析段階・Draft・失敗・期限・報告途絶を画面から確認できるようにする。

## Write Scope

- `src/app/project-maps/project-maps-logic.ts`
- `src/app/project-maps/project-maps-api.ts`
- `src/app/project-maps/project-maps.tsx`
- `src/app/project-maps/project-maps.module.css`
- `tests/project-maps/interaction.integration.test.ts`
- `tests/project-maps/render.integration.test.ts`

## 対象

- [x] 親R6の設計レビュー後、上記Scopeで実装・局所検証を行う。
- [x] 設計時点のScope案。実Dispatch前にSourceと接続先を照合し、必要な追加PathだけをCoordinatorが予約する。

## 対象外

- 親R6の対象外をすべて引き継ぐ。別Repository、共有要件、正式TicketとSummaryをWorkerが編集しない。
- 外部接続、秘密値取得・出力、開発DB変更、Commit・Push・Merge・Deploy、実分析の再開始。
- 現在の未Commit変更の上書きや破棄。

## 受け入れ条件

- [x] 実行段階、開始時刻と最終報告時刻を表示し、受付済みを解析中と誤表示しない。
- [x] 最終報告から60秒以上の途絶は未確認の警告とし、解析停止や失敗と断定しない。
- [x] 進行中だけ5秒間隔を目安に再取得し、対象切替・ページ離脱でcleanupする。古い応答が別Repositoryを上書きしない。
- [x] 既存の開始条件・対象選択・Draft承認と、保存済み未Commit差分を保持する。ページ再読込で永続記録から表示を復元する。

## 検証

- [x] 型検査・変更PathのLintと、正常状態／途絶／期限／対象切替／遅延応答／ページ離脱のinteraction・render Testを実行する。
- [x] git diff --checkを確認し、実行したCommandと未確認の境界をReportで返す。

## 実装メモ

C TicketのBrowser DTOは設計レビューで固定済み。Wはその固定DTOのMockで先行実装できる。Cの実装との接続・永続化復元は親R6の統合Gateに保持し、Mock成功だけでそのGateを受け入れない。Scopeに既存のAI利用量削除・数値Version修正があるため、開始時の差分を基準入力として保持する。

## 実装計画

Cの `initialAnalysis.progress` DTOをWebのInitialAnalysisViewへ接続する。旧APIのprogress欠落・nullは未確認として読み、ACTIVE／RUNNINGの開始条件Statusだけで解析開始を表示しない。Domain状態の意味はWebで再定義しない。

- [x] 受付済み／解析中／結果送信中／下書き確認待ち／失敗／期限切れと旧Dataの未確認、60秒途絶、5秒再取得、対象切替、旧応答、ページ離脱を対象render／interaction Testへ追加して失敗を確認する。
- [x] DTO parserへIdentity・ISO時刻・安全Reason Codeを検査する最小の進捗型を追加し、段階と時刻を既存初期分析Panelへ表示する。報告途絶の表示は「進捗を確認できません」とする。
- [x] 実行中の選択対象だけ5秒ごとに既存GETを再取得する。Effect cleanup、対象Versionと遅い応答のfenceを維持し、Browser離脱で解析取消を送らない。
- [x] `npm run typecheck`、変更PathのESLint、対象render／interaction Testを実行する。基準のAI利用量削除・数値Version表示を保持する。

## 共通制約

親R6を設計の正本とする。設計レビューと先行Contract確認前にはREADYへ変更しない。既存差分を基準入力として把握し、Scopeに含まれる他者変更との競合を解消してから編集する。新しい手書きSource・TestはTypeScript／TSXとする。

## Coordinator受入Evidence

2026-10-06: DTO parser、旧Dataの未確認、状態と時刻の表示、60秒の警告、5秒のbackground取得、順序fenceとcleanupを確認。Worker attempt 1の型検査・Test compile・対象26Test、関連17Test、変更PathのLintと差分検査が成功。Map見出しも要求の存在と実処理を混同しない表現へ修正済み。開始・Draft操作と既存差分は保持。既存Hookとparserの責務内に局所化され、新しいLayerや不要な旧経路はない。Cの実DTO・永続化・往復検証は親R6の統合Gateに保持する。

## 統合修正（同じACの再確認）

Cの実DTOでは期限切れ後に `status=EXPIRED` と `canStart=true` が両立する。開始条件見出しが `initialAnalysisStatusLabel` を使う経路で英語EXPIREDがそのまま出るため、本Ticketを再開する。既存status labelに新しいQUEUED／PUBLISHING／EXPIREDを日本語で扱う最小変更を行い、期限切れ・再開始可能の実DTOに一致したrender Testで「期限切れ」と開始可能な操作が共存することを確認する。既存の開始可否を変えず、余計な抽象化はしない。今回影響する型検査・Test compile・render Testと変更PathのLintだけを実行し、前回の無関係なinteraction／Build成功は保持する。

統合修正受入（2026-10-06）: 修正前のrender Testで英語EXPIREDを再現。新ラベル3case、実DTOに一致した期限切れ/再開始可能caseを確認し、最終型検査・Test compile・12render Test・対象Lint・差分検査が成功。独立レビューでも新DTOとの表示整合を確認。既存interactionとBuildの対象経路は変更していないため以前の成功Evidenceを保持した。
