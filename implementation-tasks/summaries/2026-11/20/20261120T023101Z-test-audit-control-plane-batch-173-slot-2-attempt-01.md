# test-audit-control-plane-batch-173 実行Summary

- Task: test-audit-control-plane-batch-173
- Worker: slot-2
- Attempt: 389bc2dd-da8d-4064-85b9-2098ac7ba9cb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:31:01.811Z

## 実行結果

静的監査: 宣言14件、登録されれば実行時ケース14件。主分類 A=8、D=6、B/C/E/F/U=0。6件のDはCI構成で対象テストファイルがコンパイル対象に入らないことを示し、テスト自体の価値がないことを意味しない。対象ファイル内のループは既存ケース内の反復であり、ケースを追加登録しない。テスト実行なし。指定ベースラインの現在HEADとの一致は未検証。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、CI workflow、package.json、各tsconfig、compiled-test runner、認可・ProjectContext実装、関連要件: 実施。テストおよびコマンド実行なし。実際の成功・失敗は未確認。

## Findings

- 報告（未検証）: CI実行経路: .github/workflows/ci.yml:18-39 → package.json:51-53, 22, 45 → scripts/quality/run-compiled-tests.ts:44-60, 71-125。project-authorization.test.tsはtsconfig.repository-remaining.json:88で明示的に組み込まれ、通常チェックで発見される想定。DB gate除外はscripts/quality/database-gate-test-paths.ts:11-13,126-153によりintegration対象のみ。project-context.test.tsはtsconfig.repository-remaining.json:33-105、tsconfig.control-plane-tests.json:38-160、tsconfig.repository-maintenance.json:28-38のincludeに存在せず、直接参照検索でも含まれないため、クリーンビルド後の通常CIでは発見されない。既存dist等の環境影響や別途手動実行は未検証。
- 報告（未検証）: tests/unit/project-authorization.test.ts:239 — A: 同じユーザーの3 Projectにつきサーバー側Role、許可・拒否、permissionVersion、ProjectContext、Permission検索キーを確認。認可とProject分離が主価値であり、最後のクエリ配列は実装詳細も含む。
- 報告（未検証）: tests/unit/project-authorization.test.ts:311 — A: canonicalユーザーと入力の不一致、idle期限ちょうど、Restore Generation不一致の各拒否とMembership未検索を1ケースで確認。requirements/02-project-access.md:111-121に関連する認可失効境界。
- 報告（未検証）: tests/unit/project-authorization.test.ts:363 — A: 1ケース内でproject-left、project-revoked、project-other-user、project-relation-mismatch、project-unknown-role、project-missingの6入力すべてがDENIED、Permission検索なし。ループは6ケース登録ではない。
- 報告（未検証）: tests/unit/project-authorization.test.ts:421 — A: 未知操作とクライアント追加roleKeyをDENIEDにし、Membership検索前に拒否。認可入力の信頼境界を検出。
- 報告（未検証）: tests/unit/project-authorization.test.ts:440 — A: VIEWERのPROJECT_SETTINGS_MANAGEに対するdisabled行とTASK_EXECUTEの行なしを拒否。前者は固定Roleマトリクス上も拒否されるため、enabled=false単独の拒否規則を分離して検出するテストではない。現実装はenabledを認可判断に使わず固定マトリクスを使用する（src/control-server/authorization/project-authorization.ts:476-486）。
- 報告（未検証）: tests/unit/project-authorization.test.ts:463 — A: MEMBERのREQUEST_CREATEとTASK_EXECUTEは旧disabled値でも許可し、VIEWERのREQUEST_CREATEは旧enabled値でも拒否。固定Role権限と保存済み旧値の互換境界を検出（requirements/02-project-access.md:67-87）。
- 報告（未検証）: tests/unit/project-authorization.test.ts:498 — A: 偽ProjectContextをPermission repositoryがDB検索前に拒否し、真正contextに対して異なるprojectIdのDB結果も拒否する。前半と後半は別の入力境界。
- 報告（未検証）: tests/unit/project-authorization.test.ts:538 — A: DB例外を正規化し、内部詳細とcauseを漏らさない。認可境界の例外情報漏洩を検出。
- 報告（未検証）: tests/unit/project-context.test.ts:27 — D（副次的価値A）: CIビルドに含まれない。真正contextの識別、freeze、assertProjectContext・projectScopeWhere・withProjectScopeのProject述語を確認。
- 報告（未検証）: tests/unit/project-context.test.ts:41 — D（副次的価値A）: CIビルドに含まれない。undefined、null、文字列、平文オブジェクト、発行済みcontextのspreadコピーに対し共通安全拒否と識別false、さらに無効contextでコールバック未実行を確認。5反復は1ケース。tests/unit/project-scope.test.ts:54は別の認可APIで平文contextも拒否するが、全入力・観測を同一境界で網羅せず、Bの根拠にはしない。
- 報告（未検証）: tests/unit/project-context.test.ts:67 — D（副次的価値A）: CIビルドに含まれない。contextとの不一致、未定義reference、別Project reference、別Project child、projectId欠落parent／childの6チェックで共通エラー、causeなし、ID非開示を確認。ループは1ケース。
- 報告（未検証）: tests/unit/project-context.test.ts:97 — D（副次的価値A）: CIビルドに含まれない。同一Projectのparent・childを受け入れ、別Projectのchildまたはparentを拒否。:67と拒否条件の一部は重なるが、正常系とparent mismatchは別の観測。
- 報告（未検証）: tests/unit/project-context.test.ts:129 — D（副次的価値U）: CIビルドに含まれない。512文字のProject IDを受け入れ、空文字、空白1文字、513文字を拒否する1ケース。上限の契約根拠は今回確認できず、実行されない事実とは別に価値分類は保留。
- 報告（未検証）: tests/unit/project-context.test.ts:141 — D（副次的価値A）: CIビルドに含まれない。偽contextによるspecification reviewのsaveは規定コードで拒否、readByOperationとreadByRequestは安全な例外となり、DBアクセスはゼロ。3操作は1ケース。
- 報告（未検証）: 静的調査ではB/Eに必要な同一入力境界・観測・故障を網羅する具体的な代替を確証できず、重複と断定しない。Fの互換性・動的参照上の廃止根拠も確認していない。実行状態Dと認可・情報保護上の価値は重なり得る。

## Follow-up

- project-context.test.tsの6ケースをCIで保護する必要性を確認し、必要ならコンパイル対象への登録を検討する。
- 指定ベースライン926772ffe2e8b13644de942190671860012db6c7と監査対象HEADの一致、および実際のCI実行結果を別途確認する。
