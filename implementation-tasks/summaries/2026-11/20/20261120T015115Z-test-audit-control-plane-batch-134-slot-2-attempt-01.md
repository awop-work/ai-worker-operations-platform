# test-audit-control-plane-batch-134 実行Summary

- Task: test-audit-control-plane-batch-134
- Worker: slot-2
- Attempt: 9b6efbae-326a-4d96-b69c-002252edef75
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:51:15.437Z

## 実行結果

静的調査で5ファイルの17宣言・登録時17ケースを確認。暫定分類はA 15、U 2、B/C/D/E/F 0。ループはいずれもテスト内部の反復であり、追加の登録ケースではない。Aは重要な契約・安全境界を検出するという評価であり、他の全テストとの一意性までは検証できていないため、最終的な削減判断としては部分的な結果。テスト実行・ファイル変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象5 test、package.json、tsconfig.control-plane-tests.json、.github/workflows/ci.yml、scripts/qualityのcompiled runnerとgate filter、関連正式Ticket: 17宣言と内部反復を確認。実行・CI結果・全代替テストとの一意性は未検証。

## Findings

- 報告（未検証）: 実行入口: .github/workflows/ci.yml:18-39 のcheckはRUN_DATABASE_INTEGRATION=0でnpm run checkを実行し、package.json:43-45,51-53 がcompiled build後に通常テストを起動する。tsconfig.control-plane-tests.json:69は対象5ファイルに一致し、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125はcompiled .test.jsを収集する。scripts/quality/database-gate-test-paths.ts:11-13,126-151の除外はintegrationパスだけで、対象unitファイルを除外しない。CI設定上の実行対象であり、実際のCI実行成功は未確認。実行状態とテスト価値は別軸で重なり得るため、Dは価値分類を自動的に上書きしない。
- 報告（未検証）: tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts:125 — U: Human Gate/settingsのport存在、共有authenticate/authorize、凍結、route key、関数型を検査。composition接続は正式Ticket AWOP-09-04-C1-I2:45-52の重要要件だが、型・同一性・凍結と公開動作が混在し、実際の挙動を別テストが十分検出するか未照合。
- 報告（未検証）: tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:113 — A: query/header/cookieの偽actorを無視し、session user由来actor、固定DTO、自分の承認待ち優先順を検査。仕様はimplementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-C1-I4-human-gate-browser-actor-context.md:28-45。
- 報告（未検証）: tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:142 — A: 未認証403、別project 404、actor/gates非開示、repository list未呼出を同一テストで検査。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:170 — A: 200/no-store、project・automation・repository・runner・配布状況のDTO、retired providers非公開と機微フィールド非表示を検査。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:225 — A: cookieなし403、認可拒否403、不正query 400、越境read model 503と情報非開示、読取抑止を検査。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:275 — A: 1登録ケース内15反復。status/reconnecting/reconnectStatus/期待HTTPは OFFLINE/true/RECONNECT_REQUIRED/200、AVAILABLE/false/null/200、PAUSED/false/null/200、OFFLINE/false/null/503、OFFLINE/false/RECONNECT_REQUIRED/503、OFFLINE/true/null/503、AVAILABLE/true/RECONNECT_REQUIRED/503、AVAILABLE/true/null/503、AVAILABLE/false/RECONNECT_REQUIRED/503、PAUSED/true/RECONNECT_REQUIRED/503、PAUSED/true/null/503、PAUSED/false/RECONNECT_REQUIRED/503、UNKNOWN/false/null/503、AVAILABLE/0/null/503、OFFLINE/true/UNKNOWN/503。成功DTOと失敗エラーを検査。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:313 — A: 1登録ケース内2反復、foreign repositoriesとforeign runners。serializer拒否とGET 503を検査する一方、property descriptor取得順・後続distribution未読も固定しており、前者は内部実装への脆い結合。テスト全体の安全境界を保ちつつ内部順序のassertionを別途見直せる。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:349 — U: Proxyの予期しない例外を固定エラーへ変換するserializer単体検査。外部露出するエラー抑止は有用だが、同じ故障をroute境界で検出する別テストとの重複は未確認。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:356 — A: 有効projectionの凍結と、runnerの空ID・危険な表示名・undefined reconnectStatus・追加field・非plain prototypeの拒否を検査。4パッチは1登録ケース内ループ、非plain prototypeは別assertion。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:378 — A: 未検証の配布metadataを投入し、GET 503の固定エラーを検査。配布物の安全性を成功値と誤認させない境界。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:403 — A: process-owned composition未接続時のproduction GETが503でfail closedとなることを検査。起動済みproduction routeの成功は検証しない。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:409 — A: mock Prisma transactionを介したscope、保存済みmap対draft-onlyのhasAnalysisResult、runnerとprovider投影、account情報非露出、偽project context拒否を検査。実DB transactionの保証は検証しない。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:505 — A: 1登録ケース内9反復。ALLOWEDのprojectId違い、userId違い、projectContext違い、operationKey違い、roleKey null、permissionVersion -1・0.5・MAX_SAFE_INTEGER+1・文字列をそれぞれ503かつread未呼出として拒否。
- 報告（未検証）: tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts:299 — A: mock persistenceとserializerを通し、current baseline、初期解析のavailability、閲覧可能artifactとconfirmed evidenceだけの投影、rawLog非露出、uninitialized/draftの表現をまとめて検査。implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-05-C0-I1-dashboard-map-evidence-read-projection.md:44-55に対応。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:113 — A: read結果がWAITING、server-owned candidate、必要evidence code 4種、task versionを返すことを検査。write呼出の不在を直接spyで検査する構成ではない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:137 — A: 1登録ケース内2反復、taskState WAITINGとREVIEW。確認成功、DONEへのnext action、更新version、内部taskImpactId非公開、candidate/evidence/actor/projectのwriter引渡しを検査。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:173 — A: stale versionとmissing evidenceをそれぞれ拒否し、前者は固定エラー形状・識別も検査。ただしwriter spyや呼出回数assertionがなく、名前の『writerより前』という主張を直接検証していない。
- 報告（未検証）: 登録数: ファイル順に1、2、10、1、3、合計17。登録時生成のtest宣言はゼロ。内部ループはsettingsで15・2・4・9反復、integration confirmationで2反復。早期assertion失敗時は残り反復が実行されない。
- 報告（未検証）: BまたはEと判定するには同じ入力境界・観測結果・故障を検出する具体的代替が必要だが、今回そこまでの照合は行えていない。Fの互換性・動的参照の全調査も未実施。基準コミット926772ffe2e8b13644de942190671860012db6c7は依頼側の提示値であり、現HEADとの一致を独立確認していない。

## Follow-up

- A候補とUについて関連unit/integrationの実際の入力・assertionを照合し、同一故障を検出する具体的代替がある場合に限りBを確定する。
- 基準コミットと調査時HEAD・対象ファイルの一致を読み取り専用のGit確認で検証する。
