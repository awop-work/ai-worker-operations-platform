# AWOP-07-02-R3: PR #77レビュー追補（意味契約と状態遷移）

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー追補）
- 種別：PRレビュー追補
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.3、10.5、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 対象PR：#77（`codex/awop-07-02-pr`）
- 依存：AWOP-07-02-C1、AWOP-07-02-C2、AWOP-07-02-R1

## 目的

Semantic Impactが対象TaskのImpactだけを比較し、別Repositoryで同じAPI契約を変更するケースをRepository差だけで`NO_CONFLICT`にしない。WRITE／WRITEの互換性を有効状態だけでなく、操作とbefore／afterの遷移として比較する。

## Write Scope

- `src/control-server/conflict/conflict-semantic-impact.ts`
- `tests/unit/awop-07-02-semantic-impact.test.ts`
- `tests/unit/awop-07-02-semantic-impact-review.test.ts`
- `tests/unit/awop-07-02-determinism-unknown.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-02-R3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

R1のSnapshot／Input契約、Physical Overlap実装、Prisma Schema／Migration、既存C0／C1／C2のTicket状態・Summary、API、Queue／Claim／Reservation、`package.json`、Force Push、PR Mergeは変更しない。Physical結果を利用する場合はR2のDecision契約を読み取り、同じ物理判定を別実装で複製しない。

## 対象

- [x] 比較対象を各Inputの`taskContractVersion.taskId`へ限定し、related TaskのImpactを対象Taskの意味判定へ混ぜない
- [x] 別Repositoryの同じAPI契約について、`COMPATIBLE_SAME_CONTRACT` Evidenceを保持しながら最終結果を`NO_CONFLICT`以外へ分類できる
- [x] `ADD`／`MODIFY`／`DELETE`のoperationとbefore／after状態を同時に比較する
- [x] DELETE×MODIFY、ADD×MODIFY、before／afterが部分的に欠落するケースを安全にレビューまたは競合へ送る
- [x] Physical結果が非独立の場合にSemantic結果を`NO_CONFLICT`へ戻さない

## 対象外

- SnapshotのDB取得とCanonical targetの構築
- Physical targetのPath overlapアルゴリズム
- Conflict Decisionの永続化・Queue／Claim／Reservationの適用

## 受け入れ条件

- [x] Frontend／Backendの別Repositoryで同じAPI contractをWRITEするInputが、互換Evidenceを返しつつ`NO_CONFLICT`にならない
- [x] Request／Responseまたは同時受入条件が両立しない同一API変更を`CONFLICT`または`NEEDS_REVIEW`へ分類する
- [x] DELETE×MODIFYとADD×MODIFYで、見かけ上のeffective stateが一致しても`NO_CONFLICT`にならない
- [x] READ／READの同一契約は互換Evidenceを維持し、未知Node・不完全なsemantic・不明な遷移は`NO_CONFLICT`にならない
- [x] Task Impact／semantic descriptor／入力順の順列に対して結果とEvidenceが決定的である

## 検証

- [ ] `tests/unit/awop-07-02-semantic-impact.test.ts`
- [ ] `tests/unit/awop-07-02-semantic-impact-review.test.ts`
- [ ] `tests/unit/awop-07-02-determinism-unknown.test.ts`
- [ ] 対象Conflict moduleの型検査
- [ ] 対象Lint
- [ ] `git diff --check`

## 実装メモ

AC-05の分類先が現段階のpure evaluatorのDecision unionに存在しない場合は、互換Evidenceを失わず、後段のConflict Review／Task Groupへ渡せる最小の非`NO_CONFLICT`結果を選ぶ。DELETEを単に「afterがない」、ADDを単に「beforeがない」として有効状態だけで比較しない。

## Evidence

- GitHub PR #77 review `5106012351`
- `requirements/07-conflict-and-gates.md` 節10.3、10.5、10.7
- `requirements/12-acceptance-scenarios.md` AC-05、AC-15

## Coordinator Review

- 2026-09-04: attempt-01 の Report、Summary、実差分を確認した。Semantic比較は各Inputの `taskContractVersion.taskId` と一致する Impact に限定され、related Task の Impact は evidence／conflict生成から除外されている。
- 2026-09-04: 同一APIのCross-Repository WRITE/WRITEは `COMPATIBLE_SAME_CONTRACT` evidenceを保持して `NEEDS_REVIEW` へ送り、operation と before／after の遷移不一致は `INCOMPATIBLE_CONTRACT`／`CONFLICT`、不完全遷移と不明operationは `NEEDS_REVIEW` へ送ることを確認した。Physical `CONFLICT`／`NEEDS_REVIEW` もSemanticの `NO_CONFLICT` へ戻らない。
- 2026-09-04: Semantic Unit 6/6、追補7/7、Determinism／Unknown 5/5、型検査、Lint、`git diff --check` は Report の成功結果と照合した。
- 判定: 受け入れ条件を満たすため、`AWOP-07-02-R3` を DONE とする。
