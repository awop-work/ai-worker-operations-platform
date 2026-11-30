# test-audit-control-plane-batch-123 実行Summary

- Task: test-audit-control-plane-batch-123
- Worker: slot-1
- Attempt: c0d88e05-a8d1-46d6-ac81-12765c159176
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:43:46.851Z

## 実行結果

静的調査で3ファイルの15宣言・実行時15ケースを確認。ケース登録を増やすループはなく、テスト本体内のループのみ。各ケースの代替テストとの入力・結果・故障の一致、または一意性の照合が完了していないため、全件を暫定Uとした。テスト実行・ファイル変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的読解: 対象3ファイル、package.json、CI workflow、tsconfig、compiled test runnerとdatabase gate filter、関連Ticket・要件: 完了。15宣言、15登録ケースを確認。実行は契約により未実施。
- 代替テストの境界・故障一致の詳細照合: 未完了。名前と検索結果だけでは重複や一意性を判断できない。

## Findings

- 報告（未検証）: 分類集計: 宣言数・実行時ケース数とも A=0、B=0、C=0、D=0、E=0、F=0、U=15。Uは価値がないという判断ではなく、一意性・重複を判定する証拠不足。各テストの実行条件とテスト価値は重なり得るため、CIに含まれることだけからAやDを決めていない。
- 報告（未検証）: CI: .github/workflows/ci.yml:3-5,33-39 のPR／手動実行のcheckが npm run check を呼ぶ。package.json:43-45,51-53 と tsconfig.control-plane-tests.json:69 で対象unitがコンパイルされ、scripts/quality/run-compiled-tests.ts:44-60,71-86,98-124 が .test.js を発見してnode --testへ渡す。除外対象は scripts/quality/database-gate-test-paths.ts:11-13,126-151 の integration パスだけ。3ファイル内にskipや実行条件は見当たらず、静的には通常CIで実行対象。ただし実際のCI結果は未確認。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:110 U — bounds the selected Project/Version relation scope: Project・Version・関連Nodeの選択とfreeze、親ディレクトリへのスコープ逸脱の拒否。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:135 U — distinguishes existing references from PROPOSED Impact Nodes: 既存／提案Nodeと関係状態の解析、提案Nodeへのサーバー所有ID混入拒否。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:159 U — binds relation proposals without allowing Supervisor-owned Version changes: サーバー指定Project／Task／Version等への結合と古いbase versionの拒否。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:181 U — requires an existing Impact Node when the semantic identity already exists: 既存SCREENと同じidentityをSCREENまたはAPI_CONTRACTとして新規提案する2入力を拒否。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:220 U — allows only Impact-to-Code Graph relation direction: Code Graphから提案Impactへの逆向きIMPLEMENTSを拒否。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:245 U — rejects out-of-scope references and missing existing edges: 関連範囲外の既存Nodeと、relatedEdgesにない既存EdgeのREMOVEをNODE_NOT_FOUNDで拒否。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:276 U — each server-owned field and selected scope mismatch fails closed: 1ケース内で結果のサーバー所有field [projectId, taskId, mapVersionId, version]、期待scope不一致 [projectId, repositoryId, taskId, mapVersionId]、既存Node禁止field [nodeKind, identityKey, displayName, responsibility, mapVersionId, version] を各々検査。ループは登録ではなく合計14入力のassertion。
- 報告（未検証）: tests/unit/awop-08-05-impact-map-contract.test.ts:292 U — workflow verification rejects each invalid generation: 0を受理し、restoreGeneration [文字列'0', -1, 1.5, NaN, Infinity] をINPUT_INVALIDとfield付きで拒否。ループは1ケース内の5入力。
- 報告（未検証）: tests/unit/awop-08-05-supervisor-impact-draft.test.ts:82 U — selects bounded Task, related Node, scope, and Evidence context: 選択Project／Task／Nodeとfreezeを確認。名前にあるscope／Evidenceの値自体はassertしていない。
- 報告（未検証）: tests/unit/awop-08-05-supervisor-impact-draft.test.ts:93 U — rejects a request for the whole Repository or unsafe scope path: INITIAL／CHANGED_PATHSのpath '.' をscope violation・field付きで拒否。名前と異なり他のunsafe pathはこのケースでは検査しない。
- 報告（未検証）: tests/unit/awop-08-05-supervisor-impact-draft.test.ts:98 U — rejects a cross-project existing Node reference: 結果の既存Nodeに異なるprojectIdを入れてscope violationを検査。src/control-server/analysis/supervisor-impact-draft.ts:196-206 と impact-map-contract.ts:875-876 の結合境界に対応。
- 報告（未検証）: tests/unit/awop-08-05-supervisor-impact-draft.test.ts:103 U — rejects a stale Map Version before an Impact association is made: expectedと異なるcontext base versionでSupervisor固有のversion conflictを検査。
- 報告（未検証）: tests/unit/awop-08-05-supervisor-impact-draft.test.ts:108 U — Supervisor rejects missing repository or task contract: [repositoryId, taskContract] をそれぞれ削除して失敗を確認。エラーコード・fieldはassertしない。ループは1ケース内の2入力。
- 報告（未検証）: tests/unit/awop-08-06-task-impact-stages.test.ts:61 U — Task Impact keeps Task, Repository, Map Version, Node, Evidence, and Validation references: parse後の各参照とfreezeを確認。
- 報告（未検証）: tests/unit/awop-08-06-task-impact-stages.test.ts:73 U — Task Impact rejects duplicated Path/Symbol data and cross-scope references: path、symbol追加と異なるrepositoryのMap Version、異なるprojectのValidationをそれぞれ拒否。
- 報告（未検証）: 要件根拠: spec側 requirements/08-maps.md:66,156,162-170,184-199 は関連範囲・Version・参照・Path/Symbol非重複を規定。implementation-tasks/08-maps/tickets/AWOP-08-05-C0-impact-map-contract.md:25-34、AWOP-08-05-C1-supervisor-impact-draft.md:27-40、AWOP-08-06-C0-task-impact-stages.md:23-34 に関連ACがある。これは重要性の根拠だが、単独で各テストの一意性は証明しない。
- 報告（未検証）: 基準コミット926772ffe2e8b13644de942190671860012db6c7について、提供された開始時git statusは短縮926772fと一致するが、現在のHEADや対象ファイルの後続変更は別途検証していない。

## Follow-up

- 同じ入力境界・観測結果・故障を検出する他テストを具体的なfile:lineまで照合し、UをAまたはB等へ再分類する。特にC0とSupervisorのscope／stale検査は異なる公開関数とエラー変換を通るため、名称の類似だけでBにしない。
- 現在のHEADと対象ファイルの差分を読み取り専用で確認し、指定baselineからの変更有無を確定する。
