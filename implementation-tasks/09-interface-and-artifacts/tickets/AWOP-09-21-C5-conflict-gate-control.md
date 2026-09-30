# AWOP-09-21-C5: 仕様変更と独立した競合を分けHuman Gate担当を決める

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/07-conflict-and-gates.md`（07-conflict-and-gates、12-acceptance-scenarios AC-04、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1、AWOP-09-21-C13
- 所有Repository：`awop-control-plane`

## 目的

仕様変更と独立した競合を分けHuman Gate担当を決める。

## Write Scope

- `src/control-server/conflict/`
- `src/control-server/gate/`
- `src/control-server/request/`
- `tests/unit/awop-09-21-c5-conflict-gate-control.test.ts`
- `tests/integration/awop-09-21-c5/`

## 対象

- [x] 新依頼が既存仕様の変更・置換か、別々に有効な仕様の食い違いかを保存済みContract／Evidenceと照合する
- [x] 意図不明なら新RequestのRequesterへ質問し、変更なら再承認とTask見直しへ送る
- [x] 真の仕様競合だけHuman Gateにし、元の要件・仕様チケットRequesterを初期承認者とする

## 対象外

- WebのGate表示、ファイル競合判定の全面改修

## 受け入れ条件

- [x] 単なる仕様変更でHuman Gateを作らない
- [x] 真の競合では食い違い、推奨案、根拠、影響と元Requesterを記録する
- [x] Requesterが判断不能・他RequesterのTask変更・Project全体優先順位はAdminへエスカレーションする

## 検証

- [x] 変更／競合／不明の分岐Integration
- [x] Requester不在・越境・Version競争の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness 2026-09-30）

依存するC1とC13はDONE。`requirements/07-conflict-and-gates.md` §10.2、§10.5、§10.6の変更・独立競合・意図不明の区分とRequester／Admin判断境界を確認した。Control Plane Group Branchには`origin/develop`と`origin/main`を取り込み済み。ただし、C2-D1の実行中attemptが`tests/unit/`と`tests/integration/`を所有し、本Ticketの`tests/`とWrite Scopeが重なるため、同時DispatchはCoordinator Toolingに拒否された。C2-D1のScope解放後にREADYを判定する。親にない仕様や外部接続を追加しない。

## Coordinator Review（readiness更新 2026-09-30）

C2-D1はDONEとなりControl Planeの共有Write Scopeを解放した。C1・C13の依存もDONEで、要件上の変更・競合・不明の三分岐とRequester／Admin境界は確定済み。既存Group Branch上で本Ticketの差分・局所Integrationを進められる。C12-D2は同じControl PlaneのTransport・Test Scopeを使うため、本Ticketと並行Dispatchしない。

## Coordinator Review（attempt 1）

blocked Reportを回収したが、`local-test-db` ProfileがWorkerのCodex起動前にDB接続元を利用できず停止した。変更Pathは空で、Ticketの仕様・外部前提Blockerではない。IN_PROGRESSを維持し、`none` Profileで同じTicketを再割当する。必要な専用`awop_test` Integrationは、Workerの局所差分とTestを確認した後、Coordinatorの既存の安全な専用DB手順で実行する。

## Coordinator Review（attempt 2）

partial Reportを回収した。変更・不明・独立競合の判定と元RequesterのGate作成は局所Unit 9件で確認した。Coordinatorが専用`awop_test`で対象Integrationを実行したところ本体2件は成功したが、`after`でProjectの`project_automation_settings`を削除せずProjectを削除し、外部キー違反でTest全体が失敗した。また`createSpecificationConflictControl`を製品の実行経路から呼ぶ箇所がなく、質問・再承認・Task見直し・Admin引継ぎのPortは未接続でも成功結果を返す。これでは対象の振分けが実際のRequestから発生しない。IN_PROGRESSを維持し、同じTicketで専用DB Fixtureの後片付けと、保存済み意図Reviewからの本番接続・必要なPortの動作を修正する。C13 Migration Indexの全体Check失敗はC5差分外として別に照合し、C5固有の検証を先に完了する。

## Coordinator Review（attempt 3）

partial Reportを回収した。保存済み意図ReviewからConflict Controlを呼び、Requester質問とGate保存へ接続した実差分を確認した。Fixture後片付け修正後の専用`awop_test`は2件成功・失敗0・skip0。Unit 10件、Typecheck、Test compile、差分検査も成功。ただし本番Compositionの再承認・Task見直し・Admin引継ぎは既定で`unavailableSpecificationConflictEffect`を呼ぶだけで、実Adapterがない。通常Requestで仕様変更・Admin引継ぎを完了できないため受入しない。同じTicketで既存のRequest再承認、Task計画見直し、Human Gate担当変更の所有処理へ接続し、通常Compositionの三分岐を局所Integrationで確認する。また競合対象TaskをIDの辞書順の先頭から選ばず、保存済み根拠との対応を照合し、確定不能なら任意のTaskへGateを結び付けない。全体CheckのC13 Index不一致は対象外の既知失敗として保持する。

## Coordinator Review（attempt 4）

Reportを回収。既定Production Adapterの再承認・Task計画Revision・Admin Gate保存とTask Impact照合を確認し、Coordinatorの対象Unitは13件成功。通常Compositionの三分岐も成功した。ただし新規`escalateToProjectAdmin`のDB create／update処理は、既存のDB2件（Requester Gate作成・再送、越境拒否）の対象外であり、ReportのDB Evidenceもattempt 3の結果を再掲している。追加したAdmin保存の正常・再送・越境拒否を既存局所DB Fixtureで確認してから受入する。コード接続の修正を繰り返さず、この永続化の不足Evidenceだけを補う。

並行実装のためTest Scopeを本Ticket固有のファイル／Directoryへ限定する。C12-D2とはSourceが重ならないため同時実装可能。共有生成物を消す全体Build／Test compileは並行して実行せず、局所検証を先に進め、必要なCompileはCoordinatorが順序を調整する。

## Coordinator Review（attempt 5）

partial Report回収。Admin Gateの正常作成・再送更新・越境拒否を既存DB Fixtureへ追加した。CoordinatorがNode 24・JITI alias指定でSourceを直接読み、共有生成物を変更せず専用`awop_test`を実行した結果、4件中3件成功・1件失敗・skip0。Requester Gateと両越境拒否は成功したが、Admin Gateの初回保存が`SPECIFICATION_CONFLICT_GATE_STORE_UNAVAILABLE`で失敗する。DB接続は成功しており、外部Blockerではない。元のPrisma例外を秘密情報を出さない範囲で特定し、保存処理を修正して同じ4件を通す。IN_PROGRESSを維持する。C12-D2の並行作業は継続する。

## Coordinator Review（attempt 6）

partial Report回収。既存のOPEN仕様競合GateをAdmin判断へ引継ぎ、同Taskでの重複Gate作成を避ける修正と、Prisma競合Errorの分類を確認。Coordinatorが同じ安全Guard・Node 24・JITI Source直接実行で専用`awop_test`を再検証し、4件成功・失敗0・skip0・cleanup成功。WorkerのUnit15件、Typecheck、対象Lint、差分検査も成功。attempt 4の通常Composition三分岐と合わせ、対象ACの実差分と必要な局所検証を確認した。追加製品修正・成功済みTestの再実行は不要。Reportの残件はCoordinatorのDB Evidenceを反映したcompleted提出だけで、提出後に`_accept`する。親E2EとPRは最終Gateへ残す。
