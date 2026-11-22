# test-audit-control-plane-batch-138 実行Summary

- Task: test-audit-control-plane-batch-138
- Worker: slot-1
- Attempt: 9725b717-8359-40d9-afa4-2373deede9a9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:53:59.964Z

## 実行結果

静的調査のみ。実際の登録は15宣言・通常時15 runtime cases（repository 5、comment API 6、current-user API 4）。動的なtest登録はなく、ループは各test内部の反復。主分類 A=14、U=1、B/C/D/E/F=0。実行状態と価値は別軸であり重なり得る。テスト実行・外部接続・ファイル変更なし。指定baselineとの差分は検証できていない。

## 変更Path

- なし

## 検証

- 静的読取: 3対象テスト、package.json、tsconfig、CI、テスト発見・除外処理、関連仕様・Ticket・統合テスト: 15件を分類。実行なし。Git HEADとbaselineの照合は利用可能な実行ツールがなく未実施。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:3-5,33-39 のPR／手動checkは RUN_DATABASE_INTEGRATION=0 で npm run check。package.json:22,45,51-53、tsconfig.control-plane-tests.json:69 が3ファイルをコンパイルし、scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125 が実行対象を発見。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationパスのみなので、この3 unitファイルは通常対象。成功や実際のCI実行履歴は未確認。
- 報告（未検証）: 仕様根拠: requirements/09-interface-and-artifacts.md:69、requirements/02-project-access.md:75。正式Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-14-C0-task-comment-store.md:24-29,36-46 と AWOP-09-14-C1-task-comment-api.md:25-28,34-44 が永続化・スコープ・ロール・入力・CSRFを要求。以下のAは確認した証拠で重要な境界を直接検出するという判断であり、全リポジトリに同等テストが絶対にないという証明ではない。
- 報告（未検証）: tests/unit/awop-09-14-C0-task-comment-repository.test.ts:165 A — appends server-owned comments, trims the body, and lists in sequence order: server ID、連番0/1、trim、投稿者・表示名・日時、順序、凍結・Dateコピー、Task version/state不変。実DBの tests/integration/awop-09-14-C0/task-comment-repository.test.ts:241-296 は並行保存と順序等を検証するが、凍結や同一の逐次入力・表示名全体は同じではない。
- 報告（未検証）: tests/unit/awop-09-14-C0-task-comment-repository.test.ts:210 U — requires Task existence and rejects cross-Project reads and appends: 不在Task・他Project Taskのlist、他Projectからのappendをnot_foundとし件数1を確認。実DBテスト tests/integration/awop-09-14-C0/task-comment-repository.test.ts:298-312 は非常に近いが、直後の件数1検証と同一fixture条件は確認できず、完全なBか独自のAか未確定。
- 報告（未検証）: tests/unit/awop-09-14-C0-task-comment-repository.test.ts:241 A — rejects untrusted scope, blank body, and overlong body before persistence: 偽projectContext、空白、4001文字、client-owned commentIdを拒否、transaction未開始・挿入なし。実DB側:317-334は空白・長文のみで偽context等は検証しない。
- 報告（未検証）: tests/unit/awop-09-14-C0-task-comment-repository.test.ts:260 A — maps a failed save to a safe error and rolls back the inserted row: 挿入後に例外を発生させ安全な例外文とメモリtransactionのrollbackを検証。実DB側:336-364は重複IDによる保存失敗であり、同じ挿入後障害ではない。実DBのatomicity証明ではない。
- 報告（未検証）: tests/unit/awop-09-14-C0-task-comment-repository.test.ts:279 A — rolls back an inserted comment when neither author name is usable: authorの空白/空白、null/数値の2入力で挿入後失敗とrollback、続いてnull/fallback文字列で成功と1件を確認。ループは登録生成でなく1 runtime case。
- 報告（未検証）: tests/unit/awop-09-14-C1-task-comment-api.test.ts:135 A — GET and POST allow every Task-viewing Project role and use server-owned fields: VIEWER、MEMBER、PROJECT_ADMINの3反復でGET DTO、POST 201、trim、認証主体のauthor、project/task引渡しとTask状態不変を確認。3ロールは個別test登録ではなく1 case。統合テスト tests/integration/awop-09-14-C1/task-comment-api.test.ts:37-42,68-112 はMEMBERの実DBフローで3 roleやDTO全項目を代替しない。
- 報告（未検証）: tests/unit/awop-09-14-C1-task-comment-api.test.ts:190 A — POST rejects CSRF and Origin failures before parsing or persistence: CSRF token欠落とforeign originで403、認証呼出しなし・appendなし、欠落時のエラーコードを確認。実DB API側:130-141はCSRF欠落のみでforeign originと認証前の境界をカバーしない。
- 報告（未検証）: tests/unit/awop-09-14-C1-task-comment-api.test.ts:219 A — POST rejects blank, overlong, malformed, and client-owned input: 空白、4001文字、余分なtaskCommentId、不正JSONの4入力それぞれ400とエラーコード、appendなし。4回の反復は1登録。
- 報告（未検証）: tests/unit/awop-09-14-C1-task-comment-api.test.ts:241 A — authentication, Project authorization, and Task scope failures hide comment data: 未認証、認可拒否、Task不在、別ProjectのTaskについてGET/POST 404、list/append未実行。実DB API側:114-128はGETの異Project・Task不在だけ。
- 報告（未検証）: tests/unit/awop-09-14-C1-task-comment-api.test.ts:315 A — persistence failures return a stable safe response: list例外の紛らわしいcodeを含む内部エラーを503固定コードに変換し、append例外の応答にも内部情報が含まれないことを確認。
- 報告（未検証）: tests/unit/awop-09-14-C1-task-comment-api.test.ts:340 A — expected repository outcomes preserve HTTP responses: repositoryのinvalid→400、forbidden→404、not_found→404をGET/POSTの各組合せでコードとともに確認。3 status×2 methodの6反復だが1登録。
- 報告（未検証）: tests/unit/awop-09-15-C0-current-user-api.test.ts:54 A — GET /api/auth/me returns the session user ID and configured display name: cookie由来のsession主体を読み、200・no-store・trim済み表示名およびuserIdを返すことを厳密検証。
- 報告（未検証）: tests/unit/awop-09-15-C0-current-user-api.test.ts:64 A — GET /api/auth/me falls back to the GitHub account name when app name is blank: 空白表示名時にGitHub名にfallbackして200を返す公開結果。
- 報告（未検証）: tests/unit/awop-09-15-C0-current-user-api.test.ts:74 A — GET /api/auth/me does not read a user for missing, malformed, or expired sessions: 3種で401/固定エラー、認証は1回のみ、user読取なし。expiredはauthenticateがnullを返すスタブであり実際の期限判定ではない。
- 報告（未検証）: tests/unit/awop-09-15-C0-current-user-api.test.ts:103 A — GET /api/auth/me returns a safe unavailable response for database and user data failures: readUser例外および表示名null／fallback空文字で503固定コード、例外側はno-storeも確認。
- 報告（未検証）: 未解決の仕様差: implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-15-C0-current-user-api.md:24-26,32-36 はdisplayName以外を返さないと記載する一方、対象テスト:60はuserIdを明示要求。後続の正式な契約変更をこの調査では確認できず、テストを旧仕様Fと断定しない。
- 報告（未検証）: 実行状態は価値分類と独立: 現行ファイルにskip条件は見当たらずDの根拠なし。条件付きDB統合テストの通常CIでのskipやPR専用gateの有無を、対象unitのD判定に流用しない。

## Follow-up

- current-user APIのuserId返却について、後続の正式仕様・公開Protocol契約と消費側を照合し、Ticketとの不一致を解消する。
- repository scopeケース:210について、より広い代替候補と完全に同じ副作用検証があるかを確認する。
- baseline 926772ffe2e8b13644de942190671860012db6c7 と実際の調査対象HEADの一致を、適切なread-only Git手段で確認する。
