# review-audit-events-dec03j 実行Summary

- Task: review-audit-events-dec03j
- Worker: slot-1
- Attempt: 68113483-3ae0-4506-88db-d3f5b4f56b4f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:47:38.518Z

## 実行結果

固定版の製品経路と既存比較から、監査読取りの通常構成と具体的な差、分類制約、Project作成時の追記を確認した。全追記経路の入力・保存値と同時実行時の等価性は未確定。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両固定版の存在を確認。Gitは一時キャッシュを作成できない警告を出したが、参照の読取りは成功した。
- 固定版の git show / git grep と既存照合台帳の読取り: ソースと既存試験のアサーションを確認。テストの再実行、DB接続、環境作成は行っていない。

## Findings

- 報告（未検証）: 【読取りの製品構成】旧26d9455の src/app/api/projects/[projectId]/audit/route-implementation.ts:411 の handleGet は認証・認可後、検索と可視性判定を呼ぶが、src/auth/server-bootstrap.ts:2148 は audit 依存が指定された場合だけ接続する。既存比較 docs/migrations/rust/2026-11-30-parity/project-read-access.md:7 は起動した旧通常構成で一覧・詳細とも7利用者全員に503だったと記録する。Rust 81a55d6 は crates/awop-control-plane/src/http.rs:166 で browser_audit::routes を組み込み、同資料では有効所属者4人に200、残り3人に403。旧通常構成の503を、読取りロジック自体の比較結果と混同できない。
- 報告（未検証）: 【audit-event-query.ts】旧 createAuditEventQuery は src/control-server/audit/audit-event-query.ts:765、検索条件解析は同:321、保存行の再検証は同:509。旧ルート handleGet の呼出は route-implementation.ts:429、434、450。Rustは crates/awop-control-plane/src/browser_audit.rs:322 の list、同:349 の detail、同:126 の query、同:185 の apply_filters、同:274 の project_event が対応する。旧ユニット試験 tests/unit/audit-event-query.test.ts:41 はProject条件と期間の両端を検証し、同:76 はREQUEST・CONTRACTに限り外部resolverを呼ぶこと、同:213 は保存行の再検証と不要な生データの除外を確認する。
- 報告（未検証）: 【読取りの直接比較】旧ルート・認証・クエリ・Prismaを試験用に接続した比較は docs/migrations/rust/2026-11-30-parity/project-read-access.md:9 と audit-read-filters.tsv:2 に記録される。タスク履歴4件のID・順序は一致したが、空オブジェクトの保存メタデータは旧が項目を省略し、Rustが safeMetadata: {} を返した（同TSV:16）。from=2020-02-30T10:00:00.000Z は旧200・2件、Rust400・0件（同:51）。from=2020-02-29T10:00:00.000001Z は旧4件、Rust2件（同:55）。退会・解除・未参加者は両版403（同:10）。これは試験用可視性関数を使ったタスク履歴に限る。
- 報告（未検証）: 【audit-event-contract.ts】旧 src/control-server/persistence/audit-event-store.ts:350 の append は同 contract.ts:965 の validateAuditEventAppendInput を呼び、Project対象ID、対象とイベント種別の組合せ、メタデータなどを検証する。Rust製品の対応は集中した同名関数ではなく個別INSERTと配布DB制約である。docs/migrations/rust/2026-11-30-parity/database-operation-audit.md:39 は旧追記検証とRust DB制約を13対象×23種別で比較し103許可・196拒否すべて一致と記録する。直接の各組合せは audit-event-classification.tsv:2、12 など。これは分類判定の証拠であり、日時・属性値・業務操作との同時確定までの一致を意味しない。旧 tests/unit/audit-event-contract.test.ts:66 はPROJECT、STATE_CHANGE、ACCEPTED等の検証結果を明示する。
- 報告（未検証）: 【audit-event-store.ts】旧 persistValidatedAuditEvent は同:178、233、258 でProject行をFOR UPDATE後、そのProjectの最大sequence+1を外側transaction内に保存する。旧 tests/integration/awop-09-10-audit-event-store.test.ts:136、159、185 はそれぞれ初回sequence 0と保存値、外側transaction失敗時の行なし、同一Project同時追記のsequence 1・2をアサートする。これらはDB条件によりskipされ得る（同:138、161、187）ため、今回の読取りは実行成功の証明ではない。Rustの直接INSERTは audit-append-sites.tsv:2 以降の28箇所で、同じtransactionに書き、27箇所はProject最大値+1を使う。Project作成時の crates/awop-control-plane/src/browser_project_create.rs:164、182 はMEMBERSHIPとMAPのSTATE_CHANGE/ACCEPTEDをsequence 0、1で保存してcommitする（台帳:10）。
- 報告（未検証）: 【audit-context.ts】旧 contract.ts:612 が validateAuditEventContext を呼ぶほか、旧 project-repository.ts:359 の auditContextFromInput と membership-repository.ts:386 の auditFieldsFromInput が製品入力を検証する。Project作成で旧 project-repository.ts:594、896 はMAP/STATE_CHANGE/ACCEPTED、mapAction=CREATE、mapVersionNumber=0を追記し、membership-repository.ts:457、968 は初期所属のCREATEとroleKeyを同一transactionに渡す。Rust browser_project_create.rs:144、164、182 はUSER、MEMBERSHIPまたはMAP、対応するCREATE属性と世代を保存する。これらは具体的な作成経路の対応であり、一般的な旧AuditContext入力検証全体とRustに共通関数があることの証拠ではない。旧 tests/unit/audit-context.test.ts:63、81、111、155、178 は正常値、bigint世代、必須項目、未発行ProjectContext、危険な属性の判定をアサートする。

## Follow-up

- 未確認：REQUEST・CONTRACTの未承認履歴の可視性、他Project混在、ページ境界での直接比較。既存タスク比較は試験用resolverを用いており、この条件を証明しない。
- 未確認：Rustの各追記呼出元のProject行ロック取得と競合時のsequence・失敗結果。最大値+1と同一transactionの存在だけでは旧の同時追記テストと等価と判定できない。
- 未確認：各イベント経路のID、digest、時刻、メタデータ、失効世代、失敗時rollbackの個別比較。特に provider permission の旧監査・方針保存に対応するRust製品呼出先は database-operation-verdicts.tsv:6、8 と database-operation-audit.md:9 で未特定とされる。
- 未確認：旧AuditContextの不正入力や安全な属性の全条件について、実際のRust製品入口・DB保存状態との直接比較。分類299組の一致はこの範囲を証明しない。
