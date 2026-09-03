# AWOP-07-02-R5: PR #77レビュー追補（同一Repository内のSemantic WRITE境界）

- 状態：BACKLOG
- 優先度：P0
- 見積もり：2人日（PRレビュー追補）
- 種別：PRレビュー追補
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 対象PR：#77（`codex/awop-07-02-pr`）
- 依存：AWOP-07-02-C1、AWOP-07-02-C2、AWOP-07-02-R3

## 目的

同一Repository内で物理File／Nodeが独立していても、同じAPI、Data Model、Feature、Use Caseなどのsemantic targetへ複数TaskがWRITEする場合は意味上独立と扱わない。Repository差を条件にせず、互換な同一semantic targetのEvidenceを保持したまま最終結果を`NO_CONFLICT`以外へ渡す。

## Write Scope

- `src/control-server/conflict/conflict-semantic-impact.ts`
- `tests/unit/awop-07-02-semantic-impact-review.test.ts`
- `implementation-tasks/summaries/AWOP-07-02-R5/`（新規Summaryのみ）

R1／R2／R4のSnapshot／Physical実装、既存C0〜C2／R3のSummary／Ticket status、Prisma Schema／Migration、API、Queue／Claim／Reservation、`package.json`、Force Push、PR Mergeは変更しない。既存のoperation／before／after比較、Physical結果の安全側伝播、Cross-Repository互換WRITE Evidenceを維持する。新しいDecision種別が必要な場合は実装を広げずCoordinatorへ返す。

## 対象

- [ ] 同一Repository・別File／別Nodeの同一semantic targetへの互換WRITEを、物理独立だけで`NO_CONFLICT`へ落とさない
- [ ] 同一semantic targetへのWRITEはRepositoryに関係なく意味関係のEvidenceを保持し、後段Review／Task Groupへ渡せる非`NO_CONFLICT`結果にする
- [ ] READ／READの同一semantic target、独立したsemantic target、既存の物理競合／unknown伝播を維持する
- [ ] 同一Repositoryの別File／別Nodeに同じAPI契約を持たせた否定fixtureを追加する

## 対象外

- SnapshotのDB取得とReservation／Repository context境界（R4）
- Physical File／Node overlapとPath coverage（R2）
- Conflict Review／Task Group／Human Gateの後段処理
- Conflict Decisionの永続化・適用、API、Schema／Migration

## 受け入れ条件

- [ ] 同じRepositoryの別File／別Nodeが同じsemantic IDへ同じWRITE遷移を持つ場合、`COMPATIBLE_SAME_CONTRACT` Evidenceを保持し、最終結果を`NO_CONFLICT`にしない
- [ ] Cross-Repository互換WRITEの既存分類、同一semantic targetのWRITE不一致、READ／WRITE、READ／READ、ADD／MODIFY、DELETE／MODIFYの既存結果を壊さない
- [ ] 物理Fileが独立でも意味上の同一targetがある場合、要件10.7の「物理と意味の両方が独立した場合だけNO_CONFLICT」を満たす
- [ ] Impact／descriptor／入力順を変えても結果とEvidenceが決定的である

## 検証

- [ ] `tests/unit/awop-07-02-semantic-impact-review.test.ts`
- [ ] 既存 `tests/unit/awop-07-02-semantic-impact.test.ts` の回帰確認
- [ ] `tests/unit/awop-07-02-determinism-unknown.test.ts` の回帰確認
- [ ] 対象Conflict moduleの型検査
- [ ] 対象Lint
- [ ] `git diff --check`

## 実装メモ

互換な同一semantic targetへのWRITEは、現行pure evaluatorのDecision unionに合わせて`NEEDS_REVIEW`またはそれ以上の安全な結果へ分類し、Evidenceを捨てない。`left.repositoryId !== right.repositoryId`を唯一のReview routing条件にしない。Semantic targetが同じでもREAD／READだけは実行可能性を維持する。

## Evidence

- GitHub PR #77再レビュー `5106012351` High 3
- `requirements/07-conflict-and-gates.md` 節10.3、10.7
- `requirements/12-acceptance-scenarios.md` AC-05、AC-15
