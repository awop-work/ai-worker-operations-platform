# test-audit-control-plane-batch-153 実行Summary

- Task: test-audit-control-plane-batch-153
- Worker: slot-1
- Attempt: a065f27e-a29e-4da8-93dc-b89ce0770906
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:08:25.384Z

## 実行結果

静的調査のみ。4ファイルの登録宣言は17件、各ロードあたりnode:testの実行ケースも17件。主分類はA=16、U=1、B/C/D/E/F=0。ループはテスト内の入力反復であり、別テスト登録ではない。Aは要件に関連する境界の保持候補だが、全リポジトリの代替テストとの同等性・独自性は確証できていないため暫定。独自性の確証が必要な最終仕分けは未完了。CI設定上は各ファイルが直接と集約importの両方から実行対象になり、通常の成功経路では各17ケースが2回ずつ、計34ケース実行されると推定される。実際のCI結果や実行時間は未確認。実行状態とテストの価値は別軸で重なり得る。

## 変更Path

- なし

## 検証

- 実行なし: 契約によりテスト実行・外部接続禁止。ソース、CI構成および要件の静的確認のみ。

## Findings

- 報告（未検証）: 根拠: requirements/02-project-access.md:111-133 はProject Scope、除外後の安全停止、管理者認可、正式名、busy・重複・未完了時の安全性を要求。requirements/09-interface-and-artifacts.md:3-5 は削除結果と確認の区別を要求。
- 報告（未検証）: CI: .github/workflows/ci.yml:17-39 はPRと手動実行のcheckで npm run check、DB統合を0に設定。package.json:44-45,51-53、tsconfig.control-plane-tests.json:69、tests/unit/awop-09-23-member-removal.test.ts:1-3、tests/unit/awop-09-23-project-deletion.test.ts:1-2 により集約ファイルとそれがimportする対象がコンパイルされる。scripts/quality/run-compiled-tests.ts:44-60,80-86,98-122 は全コンパイル済み.test.jsを発見してnode --testに渡す。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外はintegrationパスのみ。対象にはskip条件がない。したがって対象ファイル自体と集約ファイルを別プロセスで実行する重複が静的に示唆されるが、実行して確認していない。これは別の独立テストによるB分類ではなく、同一宣言の重複実行。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:132 — A: CSRFなしで403とAUTH_CSRF_REJECTED、認証・削除呼出しなし。ルート固有の認証境界。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:159 — A: 管理者の削除成功をprotocol parserで検証し、project、actor、participant、両version、表示名、restore generation、metadataのサービス渡しを確認。内部metadata assertionは価値が異なる。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:191 — A: snapshot GETが現在のproject versionとactive participantだけを返し、LEFTを除外する公開契約。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:241 — A: DENIEDを403 PROJECT_SCOPE_DENIEDに変換し削除を呼ばない。実際のMember/Viewer権限決定自体はモックされ未検証。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:270 — A: 余分な入力を400で拒否し、VERSION_CONFLICTを409 STALE_VERSIONへ変換する2境界。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:302 — A: URLと本文のproject不一致を403にし、レスポンスは本文project-bに紐付く。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/route.test.ts:333 — A: 単一テスト内でLAST_PROJECT_ADMIN、PARTICIPANT_NAME_MISMATCH、DUPLICATE_REQUESTを各409同名reasonとして検査し、別にPROJECT_ACCESS_REJECTEDを503 FAILED/REMOVAL_INCOMPLETEとする。3ループ反復＋1追加検査であり4登録ではない。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts:126 — A: Prisma風スタブを通しIN_PROGRESS/RUNNINGからTaskとExecutionをWAITINGにし、version、復旧情報、状態履歴を検査。実DB上の原子性は証明しない。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts:171 — A: 既にWAITINGのTaskを拒否し、version・状態・履歴を変えない。例外種別および実DB rollbackは検査しない。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/persistence.test.ts:28 — U: stub transaction例外P2034、P2010/40001、P2010/40P01はRETRY_REQUIRED、P2010/23505とP2010/metadataなしはREMOVAL_INCOMPLETE。5反復の単一登録。実際の再試行は検査せず、同一エラー境界に対する代替・独自性を確認できない。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:113 — A: CSRFなし403とAUTH_CSRF_REJECTED、認証・削除とも未呼出し。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:140 — A: GETがprotocol snapshotとしてproject ID、正式名、versionを返す。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:158 — A: 成功レスポンスとproject、actor、version、正式名、restore generation、metadataの引渡しを検査。実際のsnapshot再確認はサービスモックのため証明しない。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:192 — A: DENIEDを403 PROJECT_SCOPE_DENIEDに変換し削除しない。実Viewerの認可判断は未検査。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:223 — A: 単一テスト内でSTALE_VERSION、PROJECT_NAME_MISMATCH、PROJECT_BUSY、DUPLICATE_REQUEST各々を409と対応reasonに変換する4反復。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:253 — A: extraフィールドは400、本文project-bとURLの不一致は403でproject-bに対応した拒否結果を返す。
- 報告（未検証）: tests/unit/awop-09-23-project-deletion/route.test.ts:288 — A: 不正なALLOWEDのprojectId、userId、projectContext、roleKey、operationKey、permissionVersion=-1/0.5/MAX_SAFE_INTEGER+1/文字列4をそれぞれGET・DELETEに適用し、両方503かつsnapshot読取・削除なし。9反復、18リクエスト、登録は1件。
- 報告（未検証）: 基準commit: .git/refs/heads/develop は926772ffe2e8b13644de942190671860012db6c7と一致。開始時の作業ツリーcleanは提供されたスナップショットであり、現時点の差分は確認していない。

## Follow-up

- A候補について同じ入力境界・結果・故障を検出する独立した代替テストを追加調査し、独自性を確認する。
- 集約importと直接発見の二重実行を、許可された環境で実際のnode:test出力を確認してから整理する。
