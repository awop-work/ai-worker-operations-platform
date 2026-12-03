# AWOP-10-29-C3: Web Testの最小保証集合整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-29
- 対応要件：既存要件・ACの保証を維持するTest整理（新規要件なし）
- 対応AC：なし（Web公開境界の最小集合化）
- 依存：AWOP-10-19、AWOP-10-22
- Execution Repository：`awop-web`

## 目的

WebのTestを公開Browser／API境界、same-origin、認証・認可、失敗表示などの機能保証へ照合する。唯一のTestが固有の公開境界を保証している場合は残し、完全な重複または製品挙動を観測しないFixtureだけを削除する。安全な削除候補がない場合は削除せず、その判断をSummaryへ記録する。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.test.json`
- `tsconfig.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-29-C3/`

## 対象

- [x] Testを公開Browser／API境界、Security、failure／loading、fixture専用に分類する
- [x] 固有の公開境界を保証するTestは残し、完全に重複するCaseだけを削除する
- [x] 削除に伴うscript／tsconfigの直接参照だけを更新し、Summaryに分類と削除理由または削除候補なしの根拠を記録する

## 対象外

- `src/`、公開Web Contract、requirements、正式Ticket
- Control Plane、Runner、Protocol、中央仕様Repository
- Assertion弱体化、Skip追加、Test追加、生成物の手動削除

## 受け入れ条件

- [x] 全Testの保持・削除・未確認分類と判断根拠がSummaryにある
- [x] Webの公開境界、Security、失敗系の固有保証を欠落させていない
- [x] 削除後のTest discovery、script、tsconfigが壊れていない
- [x] C3のWrite Scope外に変更がなく、新規Testが追加されていない
- [x] 対象build／Test入口、参照検索、Lint、`git diff --check`が確認できる

## 検証

- [x] Test登録数・Path・公開境界対応の削除前後比較（2登録→2登録、Test削除なし）
- [x] `npm run build`または既存build入口（Worker attempt-03で成功）
- [x] 既存のWeb Test入口（Worker attempt-03で2件成功）
- [x] 削除Path／Test名／scriptの稼働中参照検索
- [x] `npm run lint`または既存Lint入口
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-29
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-web` Runtime worktree

## Coordinator受入Evidence

- Worker-3のpartial Reportを回収し、Web Runtimeの実差分はcleanで、`tests/api-client.test.ts`の2 Case（same-origin `/api`／credentials／no-store と absolute／non-api path拒否）を削除せず保持したことを確認した。固有の公開境界／Security保証であり、削除候補は0件、Test追加・設定変更・Write Scope外変更もない。
- Test discovery、参照検索、lint、typecheck、`git diff --check`は成功した。`npm test`と`npm run build`は依存未Installで未完了であり、`npm ci`による外部npm／GitHub依存取得には明示許可が必要なため、C3をBLOCKEDとした。
- Worker-3のattempt 2（`blocked`）Reportを回収した。削除対象・実装変更はなく、対象2 Caseは固有の公開境界／Security保証として保持された。Lint、typecheck、対象2 Test、参照検索、`git diff --check`は成功したが、依存未Installにより`npm test`と`npm run build`は未完了のため、受入せずBLOCKEDを維持する。
- ローカルnpmキャッシュとNode 24.14以上が利用可能なことを確認したため、外部接続を行わないoffline依存復元でbuild／Test入口を再検証するため`IN_PROGRESS`へ戻した。
- Worker-2のattempt-03を回収した。tracked差分はなく、既存2 Caseを削除せず保持したまま、`npm test`（2件）、`npm run build`、`npm run lint`、`npm run typecheck`、Test discovery／参照確認、`git diff --check`がすべて成功した。固有のsame-origin／`/api`、credentials／`no-store`、absolute／non-api path拒否保証は維持されている。
