# AWOP-07-02-R2: PR #77レビュー追補（物理ScopeのTask／File境界）

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー追補）
- 種別：PRレビュー追補
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.3、10.7、[08 Map](../../../requirements/08-maps.md) 節13.11
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 対象PR：#77（`codex/awop-07-02-pr`）
- 依存：AWOP-07-02-C0、AWOP-07-02-R1

## 目的

Physical Overlapが対象TaskのCanonicalなNode／File targetを比較し、Repository全体のImpactからFile access modeを推定しない。対象Path、Task、access modeが確定できないScopeは黙って捨てず、`NO_CONFLICT`にならない安全な結果へ送る。

## Write Scope

- `src/control-server/conflict/conflict-physical-overlap.ts`
- `tests/unit/awop-07-02-physical-overlap.test.ts`
- `tests/unit/awop-07-02-physical-overlap-review.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-02-R2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

R1のSnapshot／Input契約、Semantic Impact実装、Prisma Schema／Migration、既存C0／C1／C2のTicket状態・Summary、API、Queue／Claim／Reservation、`package.json`、Force Push、PR Mergeは変更しない。R1が提供するCanonical target情報だけを利用し、共有契約の追加が必要ならCoordinatorへ返す。

## 対象

- [x] Node targetの`taskId`を実際のImpactのTask IDから生成する
- [x] File targetのaccess modeをRepository内の別NodeのWRITEから推定せず、PathごとのCanonical情報から決定する
- [x] READ／READ、READ／WRITE、WRITE／WRITEのFile／Node判定を対象Task単位で行う
- [x] Multi-Repository scope、Impactなし、Canonical target不明などの未確定Scopeを`NO_CONFLICT`へ落とさない
- [x] 判定結果とEvidenceの順序・Task・Repository・target情報を決定的に保つ

## 対象外

- API／Data／Feature／Use Caseの意味比較
- Snapshot取得、Input validation、Map NodeのDB保存
- Semantic Decisionの同じ契約／before／after分類

## 受け入れ条件

- [x] 同じInput内にTask A／Task CのImpactがあっても、Task Aの物理targetへTask Cのaccess modeやTask IDが混入しない
- [x] 同一RepositoryでREAD Fileと無関係なWRITE Nodeが混在しても、READ File全体をWRITEへ昇格させない
- [x] 異なるRepositoryのscopeに対応Impactがない、またはPathごとのaccess modeが不明な場合、scopeを無視せず`NO_CONFLICT`以外の安全な結果と決定的Evidenceを返す
- [x] 同じNode／FileのREAD／READは競合にせず、READ／WRITEまたはWRITE／WRITEは競合にする
- [x] 入力順を変えても結果が変わらず、既存C0の判定表を維持する
- [x] 親Directory／範囲を表すScopeは一部の子File Impactだけでcoverage済みとせず、残りの対象範囲が未確定なら`NO_CONFLICT`へ進めない

## 検証

- [x] `tests/unit/awop-07-02-physical-overlap.test.ts`
- [x] `tests/unit/awop-07-02-physical-overlap-review.test.ts`
- [x] 対象Conflict moduleの型検査
- [x] 対象Lint
- [x] `git diff --check`

## 実装メモ

要件10.7に従い、物理targetが不明なときに独立と仮定しない。既存のDecision unionを拡張する場合はSemantic evaluatorの責務と衝突しないよう結果契約を明示し、未確定Scopeが最終的に`NO_CONFLICT`へ変換されないことをTestで固定する。

## Evidence

- GitHub PR #77 review `5106012351`
- `requirements/07-conflict-and-gates.md` 節10.3、10.7
- `requirements/12-acceptance-scenarios.md` AC-05、AC-15

## 再レビュー対応（2026-09-04）

PR #77再レビュー `5106012351` のHigh 1で、`analysisScopes.paths`の親PathとCanonical File Impactの親子重複をcoverage済みと扱う不足が指摘された。既存R2の「Pathごとのaccess modeが不明な場合は`NO_CONFLICT`以外へ送る」という受け入れ条件に対する未達として本Ticketを再開する。`scope=src`＋`src/a.ts` READに対する`src/b.ts` WRITEの回帰を追加し、明示的な完全coverage契約がない限り安全側へ分類する。

## Coordinator Review

- 2026-09-04: attempt-01 の Report、Summary、実差分を確認した。Node target は各 Impact の `taskId` から生成され、File target は Canonical `REPOSITORY_CODE_GRAPH`／`FILE` identity と Impact ごとの access mode から生成される。Repository 全体の WRITE を別Fileへ伝播させる実装は除去されている。
- 2026-09-04: Canonical target欠落、ImpactなしのScope、Path access mode不明を `NEEDS_REVIEW` と決定的 evidence へ送り、既知の物理競合は保持することを確認した。既存Physical Unit 5/5、追補6/6、型検査、Lint、`git diff --check` は Report の成功結果と照合した。
- 判定: 受け入れ条件を満たすため、`AWOP-07-02-R2` を DONE とする。

- 2026-09-04: attempt-02 の Report、Summary、実差分を確認した。親Scopeと一部の子File Impactだけが存在する場合にcoverage済みとせず、未確定範囲を`NEEDS_REVIEW`へ送る回帰を確認した。物理Unit 5/5、追補7/7、対象型検査、Lint、`git diff --check`の成功結果と照合した。
- 判定: 受け入れ条件を満たすため、`AWOP-07-02-R2` を DONE とする。
