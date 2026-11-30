# test-case-audit2-cp-dashboard-and-approval-review-1-small-2 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-1-small-2
- Worker: slot-3
- Attempt: f95f36be-7ccf-4f4a-9554-8b2ec05a9169
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:28:38.346Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の14宣言を判定した。DBを伴う製品経路とスタブによる境界検証を区別し、近い代替テストを確認した。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts|343|残す|実DBのGate一覧でログイン主体と各承認者の対応が失われると、承認待ちの優先表示を誤る。unitの同趣旨テストは読取Repositoryをスタブ化している|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:473、tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:93、spec/requirements/09-interface-and-artifacts.md:58: 判定済み
- CASE|tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts|386,412|削除可|別Projectまたは未認証の一覧要求は読取前に拒否され、主体やGateを返してはならない。両宣言は認証・認可をスタブ化しており、同じ拒否応答に加えて読取が呼ばれないことまでunitで確認済み|tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:291、tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:142、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:463: 判定済み
- CASE|tests/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|336|残す|実DBの認可と設定読取を接続し、別Projectの拒否、ProjectごとのRepository・Runner・Providerの絞り込みと読取前後の不変性を確認する。接続不良やスコープ漏れは設定情報の漏出につながる|tests/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:349、tests/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:378、tests/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:400、src/auth/server-bootstrap.ts:1523: 判定済み
- CASE|tests/integration/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts|161|残す|実DBのMap、Artifact、EvidenceをDashboard投影へ読み出す通常経路。結合や投影が壊れると現行Mapや判断根拠が表示されない。読取前後の件数も確認する|tests/integration/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts:168、src/control-server/persistence/project-dashboard-read-model.ts:29、src/control-server/persistence/project-dashboard-read-model-mapping.ts:781、spec/requirements/09-interface-and-artifacts.md:75: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|181|残す|GETの固定メタデータ、対象ID、canConfirmと内容マニフェストの非公開を検証する。投影が壊れると判断画面の情報不足や内容漏出が起こり得る。DB経路の近いテストはGETのこれら全項目を照合していない|src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:314、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:656: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|211|残す|CSRFが不正なPOSTで操作を呼ばず403を返す。境界が壊れると別サイトから確認操作が起動され得る|src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:383、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:221: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|228|残す|PROJECT_VIEWのみの利用者がPOSTするとTASK_EXECUTE認可で拒否され、確認処理を呼ばない。閲覧権限だけで統合確認できる回帰を検出する|src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:392、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:232: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|268|残す|MemberまたはAdminでも現在のTask AssigneeでなければPOSTを拒否し書込を呼ばない。役割だけで他人の確認を実行できる回帰を検出する|src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:277、src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:394、spec/requirements/04-workflow.md:226: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts|311|残す|書込操作がversion conflictを返した際にAPIが安定した409へ変換する。古い画面からの更新時に利用者が競合を認識できなくなる回帰を検出する。末尾の別harnessの呼出数assertionは、この拒否経路の呼出確認にはなっていない|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:313、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:349、src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:205: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|578|削除可|GETからPOSTでWAITINGをCONFIRMEDにし、再検査を指示する通常経路。近接する実DBテストが同じRouteと実Production compositionで結果、非公開フィールド、Task永続化まで確認する。こちらのスタブwriterの呼出数自体は製品上の追加保証ではない|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:164、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:605、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:656: 判定済み
- CASE|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts|605|残す|実DBのEvidenceを再読込して確認し、TaskをREVIEWに保ち統合確認フラグとversionを保存する経路。Production compositionや永続化の接続不良、早すぎるDONEを検出する|tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:614、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:662、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:678、spec/requirements/04-workflow.md:243: 判定済み
- CASE|tests/integration/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|133|残す|再読込したserver-owned状態からProject、Task、version、execution、candidate、Evidenceをwriterへ渡す。誤ったexecutionや対象を渡す接続不良は別の作業の状態変更につながる。実DBテストは保存結果を確認するがwriter入力の全識別子を直接照合しない|tests/integration/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:144、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:678、src/control-server/workflow/integration-confirmation-production-composition.ts:783: 判定済み
- CASE|tests/integration/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts|176|削除可|不完全なテスト用Prisma clientではwriterが公開されず確認を拒否する。同じproduction compositionと不完全clientによるUNAVAILABLE拒否をunitが確認する。実DBの通常経路は別途605行で確認される|src/control-server/workflow/integration-confirmation-production-composition.ts:765、tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:226、tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:605: 判定済み

## Findings

- 報告（未検証）: 311行のテスト名には認証とスコープが含まれるが、実際のassertionで確認するのは主にversion conflictの応答変換である。
- 報告（未検証）: DB利用テストを含め、実行はしていない。判定は指定コミットのソース、要件、近接テストの読み取りに基づく。

## Follow-up

- なし
