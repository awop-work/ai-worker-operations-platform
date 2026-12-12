# AWOP-05-06-R1: PR #76 Operation Journalレビュー整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-05-06
- 対象PR：#76
- 依存：AWOP-05-06

## 目的

PR #76のレビューコメントを、`requirements/05-local-runner.md` 8.4／8.6、`decisions/0004-correlation-transport-contract.md`、親TicketのAcceptance Criteriaと照合する。仕様矛盾が確認された場合だけ、Operation Journalの最小修正と回帰Testを追加する。

## Write Scope

- `src/local-runner/operation-journal.ts`（レビュー指摘に直接対応する最小修正だけ）
- `tests/unit/awop-05-06-pr76-review.test.ts`（新規、レビュー指摘の回帰Testだけ）
- `tests/unit/awop-05-06-operation-journal.test.ts`（旧C0の状態単独Fixtureを現行lifecycle契約へ更新する最小修正だけ）
- `tests/integration/awop-05-06-journal-persistence.test.ts`（旧C0の状態単独Fixtureを現行lifecycle契約へ更新する最小修正だけ）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-06-R1/`（新規Summaryのみ）

上記2つのC0互換Test以外の既存C0〜C3 Test／Ticket／Summary、`src/local-runner/main.ts`、Transport／Session、Checkpoint、Credential／Keychain、Server側Outbox、AWOP-05-09、`package.json`、tsconfig群、Ticket statusは変更しない。C0互換Testは旧状態単独Fixtureを現行のIntent／Result lifecycleへ更新する場合だけ許可する。レビューコメントの本文が取得できない場合は、確認できなかった事実をSummaryへ記録し、推測で仕様を変更せずCoordinatorへ返す。

## 対象

- PR #76のレビュー指摘とシステム仕様・ADR・親Ticket ACの対応関係を確認する
- 矛盾がある場合は、Intent先行保存、Result／UNKNOWN、重複受信、stale identityの安全境界を壊さない最小修正を行う
- `RECEIVED`／`STARTED`／終端状態の必須Fieldと、開始後の逆戻り禁止をparse／create／updateの中心境界で一貫して検証する
- 矛盾がない場合は、根拠と未取得のレビュー情報をSummaryへ記録し、Product変更を行わない

## 受け入れ条件

- [x] レビュー指摘ごとの仕様整合または矛盾の判定根拠がSummaryに残っている
- [x] 修正が必要な場合、該当するOperation Journalの挙動と回帰Testが仕様に一致している
- [x] `RECEIVED`はlifecycle Fieldなし、`STARTED`はIntent一式、終端状態はIntent／Result一式となり、再起動時の不正JSONもfail-closedで拒否する
- [x] `RECEIVED`からの不正な終端遷移、Intentなしの`STARTED`、開始後の逆戻り遷移を低レベルAPIが許可しない
- [x] 同一Operationの副作用重複、異内容再送、旧Execution／Session／復元世代の再送許可を新たに発生させない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] レビュー指摘に対応するFocused Unit Test（修正時）
- [x] C0互換Unit／Integration Test
- [x] `npm run typecheck:runner`
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

- attempt-04の製品差分、Focused Unit Test、C0互換Unit／Integration Testを確認し、すべてWrite Scope内であることを確認した。
- attempt-05の訂正Summaryで、PR #76レビューの3指摘（lifecycle迂回、必須Field不足、C0 Fixtureの状態飛越し）が要件・ADR・親Ticket AC・実装・Testへ個別に対応付けられていることを確認した。
- `npm run typecheck:runner`、対象Test 25/25、対象ESLint、`git diff --check`はattempt-04で成功し、attempt-05では関連Pathが不変であることを確認した。
- Repository全体Lint／Test／BuildはIntegration Gate／PR CIへ委譲する。
