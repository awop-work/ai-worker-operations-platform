# control-conflict-repository-error-review-20261109 実行Summary

- Task: control-conflict-repository-error-review-20261109
- Worker: slot-1
- Attempt: 55b29df5-99f4-414e-815f-f917f6a84369
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T13:39:30.944Z

## 実行結果

Repository 固有の装飾付き Error は、検査した production consumer の範囲では plain Error に置き換えられる。ただし、catch の位置を変えるだけではエラーのサニタイズが変わるため、入力変換、DB 例外、record 変換の境界を分ける必要がある。生成フェンスの Error と transaction の所有関係は維持する。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/conflict-decision-repository.ts: 指定 SHA-256 cab05c51c678be3d64bc30bf91a1b3350cfa7befd90c7e765404c13f8a0df884 と一致。
- 指定範囲のソース、要件、正式 Ticket、および対象テストの読み取り: 静的に確認。制約に従いテスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server と src/app/api の参照検索では、Repository 固有の code、field、isConflictDecisionRepositoryError を解釈する production consumer は Repository 自身だけだった。対象 unit test はこれらに依存する。Repository の公開範囲外や動的な参照は確認していない。
- 報告（未検証）: 観測: production の直接利用は、task-plan-workflow-admission.ts:222 の transaction 内 findBySnapshot/create、task-assignee-repository.ts:225 の transaction 内 create、conflict-decision-application.ts:1259 の transaction 内 read、project-dashboard-read-model-reader.ts:596 の list。後者は同ファイル:858 で失敗を固定エラーに変換し、task-assignee-repository.ts:235 は Repository 固有属性を解釈せず unavailable に変換する。Decision application は Repository の失敗を独自の validation error として扱わず伝播するため、この区別を保つ必要がある。
- 報告（未検証）: 観測: conflict-decision-repository.ts:411-438 は generation fence と insert を同じ transaction callback に置くが、toRecord は callback の外にある。独立した Prisma transaction では変換失敗時にすでに commit 済みとなり得る。一方、transaction-bound 版は呼び出し元 transaction 内で await されるため、例外を外側まで伝播すれば先行する Queue 等の変更も rollback される。record 変換を catch の外へ移すこと自体は、この既存の commit 境界を変えない。
- 報告（未検証）: リスク: toRecord は検証済みエラーだけでなく、例えば conflict-decision-repository.ts:380 の不正な日時アクセスでも例外を出し得る。現状 rethrow は予期しない例外を固定の store unavailable に変換する。単純に toRecord 全体を catch の外へ出すと、内部例外や詳細が露出し、既存のサニタイズが変わり得る。
- 報告（未検証）: リスク: create の jsonForPrisma は transaction callback 内で failInput を出し得る。Repository 識別子を削除して catch で全例外を store unavailable にすると入力エラーが変わる。逆に全 Error を再送出すると DB の生エラーを露出する。readProjectId と normalizeCreateInput にも Repository 識別子の再送出があるため、判別削除に合わせて不要な入れ子の catch を整理する必要がある。
- 報告（未検証）: 提案: DB に渡す JSON 値を transaction 開始前に検証・変換し、Repository が意図的に出す固定文言の plain Error は DB catch の外で発生させる。transaction の catch は isGenerationFenceError をそのまま再送出し、それ以外の DB/transaction 例外を固定の store unavailable Error に変換する。record 変換はその catch の外に置き、想定外の変換例外も固定メッセージに変換できるよう内部を整理する。既存の入力・scope・integrity 用固定文言を維持すれば、内部 metadata の除去による外部メッセージ変更を避けやすい。新たな custom Error factory は不要。
- 報告（未検証）: 安全条件: conflict-decision-repository.ts:324-367 の Project 照合、Snapshot hash・identity の再検証と Task/Node binding、:291-308 の actor binding、および :447-453、:467-468、:477-496 の Project scoped lookup/filter を維持する。cross-project ID と不存在は同じ null のままにする。generation-fence.ts の capability と isGenerationFenceError による識別は変更しない。
- 報告（未検証）: 検証提案: tests/unit/awop-07-03-conflict-decision.test.ts の既存の改ざん前後、Project oracle、参照・actor binding、stale generation のケースを維持し、Repository 固有 code 判定を固定メッセージと安全な失敗の検証へ更新する。加えて DB 例外の詳細非露出、異常な record 変換、transaction 内 JSON 変換失敗、generation fence の識別維持を確認する。
- 報告（未検証）: 検証提案: tests/integration/awop-07-03-conflict-decision-persistence.test.ts の保存・読取、cross-project と不存在、stale generation での未保存を専用 DB で skip なしに実行する。既存の duplicate 検証は任意の Error を受け入れるため、サニタイズの証明には不十分。呼び出し元 transaction 内で Decision 処理失敗後に先行 mutation が残らないことも実 DB で確認する。対象 DB test は RUN_DATABASE_INTEGRATION=1 と専用ローカル awop_test を必要とする。

## Follow-up

- なし
