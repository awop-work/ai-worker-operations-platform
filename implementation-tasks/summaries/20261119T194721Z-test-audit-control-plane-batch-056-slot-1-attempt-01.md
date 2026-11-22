# test-audit-control-plane-batch-056 実行Summary

- Task: test-audit-control-plane-batch-056
- Worker: slot-1
- Attempt: dd1cf0ab-1d72-46ea-9c6d-94f7d6928677
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:47:21.558Z

## 実行結果

読み取りのみの独立監査。14個の静的test宣言から15個の実行時ケースが登録される。主分類は実行時 A=14、U=1、B/C/D/E/F=0。静的宣言数では A=13、U=1。テストは実行していない。分類は各ケース内の最も重要な検出価値に基づき、ケースの全assertionが唯一とは主張しない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled test runner、関連要件とTicket: 宣言と生成パラメータ、想定CI経路を確認。テスト・ビルド・外部接続は実施していない。

## Findings

- 報告（未検証）: CI経路: .github/workflows/ci.yml:3-5,33-39 のPR／手動checkは npm run check を実行し、package.json:43-45,51-55 と tsconfig.control-plane-tests.json:75-77 により両対象をコンパイル後、regular test runnerで探索する。scripts/quality/run-compiled-tests.ts:44-60,80-86,98-122、scripts/quality/database-gate-test-paths.ts:11-13,126-151 により、これら非integrationパスはDB gate除外対象ではない。対象にskipや環境条件はない。ただし実際のCI成功や実行回数は未確認。実行状態と検出価値は別軸であり重なり得る。Dとする根拠はない。
- 報告（未検証）: 根拠仕様: requirements/09-interface-and-artifacts.md:87-103 は選択Repository、受付・実行・送信・失敗・期限切れ・Draftの区別を要求。implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C19-R16-C-viewer-progress.md:32-40 はPROJECT_VIEW、固定DTO、境界・stale拒否を明示。implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C16-membership-read-api.md:37-55 は管理者向けProject別メンバー一覧と拒否を要求。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:44 — A: queuedの全DTO、phase=RESOLVING/ANALYZING/PUBLISHING/FAILEDのstate・時刻・HTTP 200、ACTIVE/CLAIMED/EXPIREDの期限切れ、Draft優先、REVOKED非表示を同一ケースで検査。ループ反復は別登録ケースではない。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:67 — A: stale／越境抑止。binding差分10種（projectId、repositoryId、baseCommitSha、baseMapRootVersion、baseMapVersionId、baseSourceDigest、analysisMode、repositoryRunnerBindingId、runnerId、status）、permission差分4種（projectId、repositoryId、runnerId、status）、restoreGeneration不一致、report差分4種（projectId、repositoryId、analysisBindingId、runnerId）のreject、draft差分7種（projectId、repositoryId、analysisBindingId、baseCommitSha、baseMapRootVersion、baseMapVersionId、baseSourceDigest）でdraft非表示・queuedを検査。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:88 — U: unbound初回解析はqueued、REVOKEDなら非表示を検査するが、提示された仕様と調査範囲だけではunboundを維持する契約上の必要性と重複可能性を判断できない。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:94 — A: baselineをCURRENTのまま表示し、複数の整合する再分析のうち最新をqueuedとして選ぶ。現行と再解析の整合・最新bindingは上記C ticket:34,48に対応。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:109 — A、生成ケース「MEMBER reads detailed progress through PROJECT_VIEW with safe serialization」: 認可スタブでMEMBERを返し、PROJECT_VIEW呼出、200、RUNNING、公開8項目、private文字列とcanStart非公開を検査。実認可エンジンのMEMBER付与そのものは検査しない。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:109 — A、生成ケース「VIEWER reads detailed progress through PROJECT_VIEW with safe serialization」: 上記と同一のroute境界でVIEWERの許可結果を注入し、安全な進捗DTOを検査。実認可エンジンのVIEWER付与そのものは検査しない。登録パラメータは roleKey=[MEMBER, VIEWER] の2値。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:134 — A: PROJECT_VIEW DENIED時403かつmapReadに到達しないことを検査。拒否はスタブであり実権限判定は未検証。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:144 — A: serializerが不正identifier、state文字列／オブジェクト、phase、4時刻、failureCode、および必要条件を満たさないFAILED/RUNNING/PUBLISHINGを503とし、progressのない旧DTOとnullを受理する互換契約を検査。各差分は一つのケース内ループ。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:159 — A: state=[EXPIRED,DRAFT_REVIEW]×phase=[null,RESOLVING,ANALYZING,PUBLISHING,FAILED]の10組で許容DTOを200・内容一致、phaseに不整合なfailureCodeを503とする。10組は別登録でなく一つのケース。
- 報告（未検証）: tests/project-maps/viewer-progress.test.ts:177 — A: 正常Draft reviewを200とし、異なる選択Repository、未選択、root欠落、draftのroot version／binding不一致、draft欠落のDRAFT_REVIEWを503にする。
- 報告（未検証）: tests/project-members/awop-09-19-c16-membership-read.test.ts:63 — A: Adminの許可結果を注入し、Project ContextとMEMBERSHIP_MANAGEを確認、2件の公開metadata完全一致とprojectId非公開を確認する。実認可判定や実DBスコープは検査しない。
- 報告（未検証）: tests/project-members/awop-09-19-c16-membership-read.test.ts:112 — A: DENIED時403・MEMBERSHIP_ACCESS_DENIED・list未呼出。テスト名はMemberまたはViewerだが役割別の実認可を実行していない。
- 報告（未検証）: tests/project-members/awop-09-19-c16-membership-read.test.ts:129 — A: 認可済み空collectionのHTTP 200と {members: []} を検査する公開応答契約。
- 報告（未検証）: tests/project-members/awop-09-19-c16-membership-read.test.ts:138 — A: Prisma doubleを介しtrusted Project Contextのwhere条件、必要な選択項目・並び、GitHub名fallbackとcreator判定を検査。query完全一致には実装詳細も含むがProject分離の検出価値が主。実DB分離は証明しない。
- 報告（未検証）: tests/project-members/awop-09-19-c16-membership-read.test.ts:190 — A: 不正なALLOWED結果のprojectId、userId、projectContext、operationKey、roleKey、permissionVersion=-1/0.5/MAX_SAFE_INTEGER+1/文字列の9差分で503かつlist未呼出。各差分は1ケース内ループ。
- 報告（未検証）: B/Eは同一入力境界・観測結果・故障を検出する特定の代替が立証できず付与しない。特に tests/project-maps/repository-view.test.ts:71 のrole別閲覧は進捗DTOの安全性全体を証明せず、同: map-read-api.test.ts:281 の一般Map GETも進捗と同一境界ではない。C/Fも証拠不足。
- 報告（未検証）: 基準は依頼に記載された 926772ffe2e8b13644de942190671860012db6c7。開始時提供のgit状態は短縮SHA 926772f を示すが、現在HEADやファイル差分は独立検証していない。後続変更の証拠は確認していない。

## Follow-up

- Uのunbound初回解析に関する契約根拠と、同一境界を検出する代替テストの有無を確認する。
