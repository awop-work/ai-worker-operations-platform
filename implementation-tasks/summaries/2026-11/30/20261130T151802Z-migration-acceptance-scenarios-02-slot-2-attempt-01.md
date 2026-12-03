# migration-acceptance-scenarios-02 実行Summary

- Task: migration-acceptance-scenarios-02
- Worker: slot-2
- Attempt: 7eba68c1-a7af-4d95-92bd-1a036bfc993b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:18:02.706Z

## 実行結果

AC-04、AC-05、AC-15の一部について固定版のコードと既存比較記録を照合した。影響レビューの命令取得には条件付きの実測差がある。仕様競合とAPI契約の機械判定には両版の実装があるが、各ACの全経路・全試験を照合できていないため、移植差の全数調査としては未完了。

## 変更Path

- なし

## 検証

- 固定commitのgit rev-parse、git show、git grep、および指定範囲の文書・コード読取: Control Plane 26d9455／81a55d6、Runner 84ab9b8／f25d5bc、Protocol 11c5bc6／529b060の存在を確認。テストや実環境操作は実行していない。

## Findings

- 報告（未検証）: 通常経路に関係する実測差: 既存比較記録は、評価PASS後の影響レビューについて、旧TS 26d9455ではRepository所属のコードグラフノードを参照する旧試験データから次の命令を取得できた一方、Rust 81a55d6ではEMPTYとなったと記録する。Project所属の影響ノードでは両版が命令を作るが、Rustには旧版のreplanContextがない。これは旧結合試験から作った状態での比較であり、実データの存在や後続Taskへの影響は未確認。根拠: spec docs/migrations/rust/2026-11-30-parity/lifecycle.md:9-18、Control Plane 26d9455 src/control-server/workflow/task-workflow-production-continuation.ts:103-113、81a55d6 crates/awop-control-plane/src/runner_workflow_impact_context.rs:59-89。
- 報告（未検証）: AC-04: 旧TS 26d9455には仕様競合の本番構成があり、request-production-composition.ts:697,764でGate repositoryと制御を組み立てる。Rust 81a55d6のrequest_specification_conflict_gate.rs:23-44は保存済み影響から対象Taskが一意でREADY／WAITINGであることを要求し、同:45-61,93-105,118-155は元RequesterまたはAdminへの割当、根拠・影響・Gate保存を扱う。旧版からの全分岐の同等性、Gate解決後の再評価、および新旧の通常入口からDB更新までの全接続は未照合。旧結合試験 tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:352,388 はRequester向けGateとAdminエスカレーションを検査するが、この試験の存在だけで全ACを実証したとはいえない。
- 報告（未検証）: AC-05: 旧TS 26d9455のconflict-semantic-impact.ts:476-506,514-560はProjectを分離し、同一の意味IDについてREAD／WRITEと変更前後を比較する。旧通常のPlan admissionからの呼出しはsrc/control-server/persistence/task-plan-workflow-admission.ts:201-209,233-242にある。Rust 81a55d6のconflict_semantic.rs:224-248,273-282も同Project内の明示された契約を比較し、同一状態のWRITEをNEEDS_REVIEW、異なる状態をCONFLICTとする。Rustのrequest_initial_plan_conflict.rs:58-71は比較結果がNO_CONFLICT以外なら初期Plan admissionを拒否する。このコードから依存関係またはTask Groupへの分類が完了するとまでは確認できない。旧単体試験 tests/unit/awop-07-02-semantic-impact.test.ts:76-108 とRust単体試験 crates/awop-control-plane/src/conflict_semantic.rs:297-318は、異なるRepositoryの同一API契約の一致／不一致を検査する。両試験は機械判定の範囲であり、実際のFrontend／Backendの一連の協調変更を実証するものではない。
- 報告（未検証）: AC-15: Rust 81a55d6のconflict_physical.rs:253-292は同一Repository・対象の重なりで少なくとも一方がWRITEならCONFLICT、READ同士は物理競合なしとし、異なるProjectはNO_CONFLICTとする。同:305-325の単体試験はREAD／READ、READ／WRITE、順序交換、異なるRepositoryを検査する。旧TSの意味判定はconflict-semantic-impact.ts:482,521-536,547-560に同じProject分離、READ／READ、決定的な証拠並びを持つ。これらは受領可能性、同一Nodeの両立可能WRITEのFIFO、未登録Repository対応、Gate後再評価の一連の動作を実証するものではない。
- 報告（未検証）: 旧単独処理と本番の区別: 旧TSのuncertainty-routing.ts:80、conflict-review-trigger.ts:108、conflict-review-runner-recovery.ts:315には不確実性の振分け、Review起動、固定Runnerの復旧処理がある。既存調査ではそれらの組合せを通常入口から呼ぶ箇所と、同等のRust代替を特定していない。旧通常製品で提供されていた機能の喪失とは断定できない。根拠: spec docs/migrations/rust/2026-11-30-parity/standalone-capabilities.md:1-8。
- 報告（未検証）: 正式なPhase 1の範囲: spec docs/dev/task-workflow-phase1-delivery-20261009.md:19-25はMap同期とFinalizer監査保存の拡充を次フェーズへ送り、Map未同期だけではDONEを止めないと明記する。同:7-9,23-25は専用DBの正常経路と、実AI・製品OS隔離・外部GitHub操作・通常初期解析による全Map生成の未実証を区別する。この延期をAC-04／05／15の競合判定全体の延期と拡大解釈する根拠は確認していない。
- 報告（未検証）: 読取と検証の限界: 指定された3組のcommitは存在を確認したが、全ての関連コード、Runner／Protocol／Webの利用側、試験ケース、認可・競合・再開経路を網羅していない。既存の実測記録は読んだが今回再実行していない。実VPS、S3、VM、GitHubへの接続は行っていない。

## Follow-up

- 全数調査を完了するには、固定版の仕様判定からGate解決・Task再評価まで、および未登録Repository・FIFO・Explore／Conflict Reviewの旧通常配線とRust配線を、関連するDB試験の条件とともに引き続き照合する必要がある。
