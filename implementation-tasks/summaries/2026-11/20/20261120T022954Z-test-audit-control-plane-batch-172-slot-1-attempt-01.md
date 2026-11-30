# test-audit-control-plane-batch-172 実行Summary

- Task: test-audit-control-plane-batch-172
- Worker: slot-1
- Attempt: c03cb7c4-9afa-4264-a805-e965c7112b67
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:29:54.919Z

## 実行結果

静的監査: tests/unit/project-analysis-setup.test.ts は test 宣言13箇所、実行時登録21ケース。主分類は A 19、U 2、B/C/D/E/F 各0。Aは観察した重要境界に基づく評価であり、リポジトリ全体で同一検出が存在しないことの証明ではない。分類は削除指示ではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的確認: 対象テスト、CI workflow、package.json、tsconfig、compiled test discovery/filter、関連要件・integration検査: 実行なし。宣言13箇所、実行時登録21ケースをソースから数えた。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 のPR・手動実行の check が npm run check を呼ぶ。package.json:45,51-53、tsconfig.control-plane-tests.json:47、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125 により対象はコンパイルされ発見される。scripts/quality/database-gate-test-paths.ts:126-151 の除外は tests/integration のみで、同名 integration ファイル登録は unit を除外しない。条件付きskipは対象ファイルにない。実際のCI成否は未確認。実行有無とテスト価値は独立して重なりうるため、CI対象であることはAの証明でも、失敗検知力の保証でもない。
- 報告（未検証）: 仕様根拠: requirements/09-interface-and-artifacts.md:85-97 は現在の権限、Repository実行許可、Runner Session・CLI可用性、重複受付防止と進捗表示を要求。requirements/08-maps.md:76,130-134 は明示的再解析、Repository単位の分離、Admin権限を規定。現行仕様の自動開始と同文書の旧記述の関係はここでは確定せず、公開API廃止を推定しない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:51 — U — retry binding lookup only runs for a start with a selected Runner。表示時とRunnerなし開始時は問合せなし、選択開始時は1回で project/repository/runner/analyst/mode/allowed binding のwhereを確認。問合せ形状への依存と相関・認可保護の価値が混在し、実DBでの同一障害検知や代替を確認できない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:73 — A — setup selects active repositories by display name, and only the selected Runner's CLI。無効Repository除外、順序、デフォルトと明示選択、表示内容、別Repositoryに未許可Runnerの拒否を検査する。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:86 — A — explicit disabled, foreign, revoked and missing IDs never fall back。無効/外部Repository、外部/失効Runner、脱退membership、古いgenerationでnullを検査。repositoryIdの2値は同一テスト内の反復で独立登録ではない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:99 — U — null commit gets a distinct display reason。null commitで REPOSITORY_COMMIT_UNCONFIRMED を確認。tests/integration/project-analysis-setup.test.ts:180-185 に同じreader入力・理由の実DB検査があるが、手動DB gateの安定性や単独代替としての実行頻度を確認できずBを確定しない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI missing disables start even with other available Runners。選択Runnerのreport欠落で canStart false・AI_CLI_UNAVAILABLE。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI old-session disables start even with other available Runners。選択Runnerのreport session不一致を拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI old-generation disables start even with other available Runners。report generation不一致を拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI stale-heartbeat disables start even with other available Runners。選択sessionの30秒古いheartbeatを拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI unknown disables start even with other available Runners。CODEX UNKNOWNを拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI ambiguous disables start even with other available Runners。CODEXとCLAUDE_CODEが共にAVAILABLEの曖昧なreportを拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI credential-revoked disables start even with other available Runners。対象credential不在を拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI multiple-sessions disables start even with other available Runners。重複sessionを拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:106 — A — CLI principal-session disables start even with other available Runners。要求されたprincipal sessionが現行sessionと一致しない場合を拒否。上記9件すべて同じ false と AI_CLI_UNAVAILABLE を検査し、他Runnerへのfallbackを許さない。展開パラメータは missing、old-session、old-generation、stale-heartbeat、unknown、ambiguous、credential-revoked、multiple-sessions、principal-session。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:122 — A — GET authenticates, authorizes and passes exact selection with no-store。200、no-store、指定selectionのレスポンス、無効Repository 403、重複query 400、cookieなし403。authorizeの拒否そのものはモックされておらず、題名ほど認可全体を検証していない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:139 — A — another Repository baseline does not block the selected unparsed Repository。別Repositoryのcurrent mapが選択対象の初期解析を妨げない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:150 — A — POST checks the explicitly selected Repository and Runner before starting。組合せ未許可は409・startなし、許可時start、CLI不明は衝突・追加startなし。startはモックで実際の永続化は検証しない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:182 — A — authorized delegation uses the selected Owner membership and exposes only a CLI summary。委譲ownerがactive時に利用可能、session ID・生report種別を出力せず、owner脱退後は選択・明示利用を拒否。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:198 — A — production composition separates an existing correlation from new baseline issuance。既存mapの新規開始を拒否し、retry相関でreadinessを許す一方、通常表示、別Runner、session回転、binding失効を検査。Prisma delegateは合成I/OでDB検証ではない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:233 — A — setup clock and Repository snapshot exclude expired or stale active bindings。ACTIVE bindingのQUEUED進捗全項目、期限切れ・失効はEXPIRED、それ以外のsnapshot不一致はREADYで開始可能。内部反復パラメータは expiresAt=now、baseMapRootVersion=1、baseMapVersionId=old-map、baseCommitSha=old-commit、status=EXPIRED の5個であり、独立test登録ではない。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:260 — A — explicit code graph refresh admits a registered map while keeping CLI and role gates。通常の初期化済み拒否、refresh許可、CLI不明拒否、MEMBER拒否を検査。
- 報告（未検証）: tests/unit/project-analysis-setup.test.ts:273 — A — refresh GET and POST only accept explicit flags after project-admin authorization。GET flag=1とPOST boolean true伝播、異なる文字列の400、MEMBER/VIEWERのGET・POST 403とstart回数を検査。MEMBER/VIEWERは1登録内の反復。
- 報告（未検証）: 限定事項: B/Eには同一入力境界・結果・障害を持つ安定した代替が必要であり、類似テストだけでは付与していない。DやFはCI未実行・無意味なassert・互換性と動的参照を含む到達不能の立証がなく0。指定baseline 926772ffe2e8b13644de942190671860012db6c7について、提供された開始時git statusは短縮ID 926772fを示すが、現在HEADの独立確認はできていない。後続変更の証拠は観察していない。

## Follow-up

- なし
