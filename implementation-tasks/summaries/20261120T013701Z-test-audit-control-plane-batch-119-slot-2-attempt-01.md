# test-audit-control-plane-batch-119 実行Summary

- Task: test-audit-control-plane-batch-119
- Worker: slot-2
- Attempt: b4dc65ff-c290-4b60-bf97-345e5b1bda33
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:37:01.401Z

## 実行結果

静的監査: 17 test宣言・通常時17 runtime case。暫定分類はA 9、U 8、B/C/D/E/F 0。すべての分類を確定するための代替テスト・実行時挙動の証拠は未収集。ファイル変更・テスト実行・外部接続なし。

## 変更Path

- なし

## 検証

- 静的読解: 対象5ファイル、package.json、tsconfig.control-plane-tests.json、.github/workflows/ci.yml、compiled test runner、関連要件: 17宣言を確認。テスト実行は禁止されており未実行。

## Findings

- 報告（未検証）: 範囲と集計: 指定5ファイルの各 test 呼び出しを読解。登録を生成するループや test.each はなく、17宣言=通常17 runtime case。テスト本体内の反復は独立ケースを登録しない。分類はケース単位で複数 assertion をまとめ、Aは対象ファイル内で重要な振る舞いを検知する暫定評価であり、全Repositoryでの唯一性を証明した意味ではない。Uは削除推奨ではない。
- 報告（未検証）: tests/unit/awop-08-01-map-constraints.test.ts:75 A — Canonical Nodes: 正常なidentityKey保持、未知mapKindと空identityの拒否。Nodeの継続的identity要件は spec requirements/08-maps.md:164。
- 報告（未検証）: tests/unit/awop-08-01-map-constraints.test.ts:105 A — Node lifecycle: 4状態を受理、未知状態・統合先欠落・自己統合・別Project統合先を拒否。MAP_NODE_STATUSESの値はPROPOSED、ACTIVE、RETIRED、MERGED（src/control-server/persistence/map-constraints/contracts.ts:83）。繰返しは1 case内。spec requirements/08-maps.md:180,199。
- 報告（未検証）: tests/unit/awop-08-01-map-constraints.test.ts:155 A — membership graph: 有効な親参照を受理し、MERGEDの2点循環と欠落親を拒否。2件の負例と正常例が同じcaseにある。
- 報告（未検証）: tests/unit/awop-08-01-map-constraints.test.ts:209 A — Task Impact: READ/WRITE×PLANNED/VERIFIED/BASELINEの6組を受理し、不正access/phase、別task、別version、別Project evidence、余分なtaskStatusを拒否。値はsrc/control-server/persistence/map-constraints/contracts.ts:91-99、仕様はspec requirements/08-maps.md:196-199。6組は別caseではない。
- 報告（未検証）: tests/unit/awop-08-01-map-schema-contract.test.ts:71 U — MapRootのProject所有・version 0・CURRENT・一意制約とRepository-bound MapVersionの必須列とrelationをPrismaテキストで検査。spec requirements/08-maps.md:124-132に関連するが、同一faultの他検出手段や実DB保証は未確定。
- 報告（未検証）: tests/unit/awop-08-01-map-schema-contract.test.ts:94 U — Project/Task逆参照、Node identity・Repository、Version membership・parent/merge、ChangeSet・Impact関係をschema文字列で多数検査。フィールド反復はMapNodeのprojectId/repositoryId/mapKind/nodeKind/identityKeyとVersionNodeのmapVersionId/mapNodeId/status/parentNodeId/mergeTargetNodeIdで、登録は1 case。実DB上の同一保証との重複は未確定。
- 報告（未検証）: tests/unit/awop-08-01-map-schema-contract.test.ts:145 U — identity migrationのNULL/非NULL部分一意index、Project/Repository FK、scope check、backfill関連文字列を照合。SQLを実行せず、マイグレーション成功やbackfill結果を証明しない。代替の同等性は未確認。
- 報告（未検証）: tests/unit/awop-08-01-map-schema-contract.test.ts:168 U — evidence関係、Project付きFK、edge両端・impact membership、旧migration内のON DELETE CASCADE不在を文字列検査。実際にDBが拒否することや後続migrationの全体状態はこのcaseだけでは証明しない。
- 報告（未検証）: tests/unit/awop-08-01-map-schema-contract.test.ts:209 U — 6テーブルおよびVersion 0、node状態、merge先必須、impact access/phaseの旧migration CHECK文字列を検査。名前の「database-enforced」自体は実DB実行の証明ではなく、後続migration・同等な別検証は未確定。
- 報告（未検証）: tests/unit/awop-08-02-generic-analyzer.test.ts:8 A — パス正規化、root表現、親へのescapeと絶対パスの拒否および固定エラーを直接検査。安全なRepository相対パス境界に関わるが、異なる層の拒否だけでは同一boundaryの代替としない。
- 報告（未検証）: tests/unit/awop-08-03-analyzer-server-validation.test.ts:38 A — transport allowlistで正常DraftのProject/Repository/pathを受理し、source本文の余分な入力を拒否、エラーに本文を出さない。spec requirements/08-maps.md:221の本文非送信に関連。
- 報告（未検証）: tests/unit/awop-08-03-analyzer-server-validation.test.ts:58 A — server Draft ingressで絶対repository pathを拒否し固定エラーを返す。別のgeneric analyzer単体テストとは入力境界が異なる。
- 報告（未検証）: tests/unit/awop-08-03-change-set-draft.test.ts:72 A — Analyzer結果からDraftへidentity・操作・CONTAINS edge・evidence・不確実性・unsupported formatを反映し、repositoryRoot/source/rawLogを出さない正常フロー。spec requirements/08-maps.md:203-221。
- 報告（未検証）: tests/unit/awop-08-03-change-set-draft.test.ts:128 U — unreadable File Nodeと親Edge、不確実性の全オブジェクトを検査。同ファイル:72は同じ入力から同一対象のidentity/operation/path、完全Edgeと不確実性を検査するが、本caseはnodeKind/status/entryKind/mode/objectIdも確認するため全faultが重複するとは断定できない。
- 報告（未検証）: tests/unit/awop-08-03-change-set-draft.test.ts:165 U — 単一オブジェクト形式を受けProject/Repositoryを返し、Draft・nodes・analysisScopeがfreezeされる。transport利用やfreezeが公開契約か、他で同一入力・出力が守られるか未確認。
- 報告（未検証）: tests/unit/awop-08-03-change-set-draft.test.ts:179 A — Analyzer proposalに親ディレクトリ脱出がある場合の変換拒否と、エラー内での入力値非開示。generic path正規化やserver ingressとは別の変換境界。
- 報告（未検証）: tests/unit/awop-08-03-change-set-draft.test.ts:206 U — 空のTask Impact contractとextra付きworkflow入力をそれぞれ固定エラーで拒否。tests/unit/awop-08-06-task-impact-stages.test.ts:73は別のpath/symbol入力であり同一ケースの代替とは認定できない。
- 報告（未検証）: CIの静的経路: tsconfig.control-plane-tests.json:69 が全5ファイルをinclude、package.json:51-53のcheckがcompile後 test:run:regularを呼び、scripts/quality/run-compiled-tests.ts:44-60,71-125がcompiled .test.jsを収集してnode --testで起動する。.github/workflows/ci.yml:18-39のPR/manual checkがnpm run checkを呼ぶ。database-gate-test-paths.ts:11-13,126-151の除外はintegration形式のみで対象unitを除外しない。成功や実際のCI履歴は未検証。
- 報告（未検証）: 実行状態と価値は別軸で重なり得る。これらは静的に通常CIの実行対象で、対象内にskip条件は見当たらないためDは付けない。実際にCIが完走したことは確認していない。B/Eには同一入力境界・観測結果・faultを持つ具体的代替が必要で、証拠不足のものはU。
- 報告（未検証）: 比較候補としてtests/integration/awop-08-01-map-integrity.test.ts:43-54はDB上のmigration/validator検証を行うがRUN_DATABASE_INTEGRATION依存のskipがあり、各文字列検査すべてと同等とは未検証。値分類と実行条件を混同しない。
- 報告（未検証）: 基準commitは依頼で指定された926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusは926772fを示すが現在HEADや作業ツリーとの差分は独立確認しておらず、それ以降の変更の有無は未確定。

## Follow-up

- U 8件について、同一入力・観測結果・故障を検出する代替の実コードとCI条件、schema移行後の実DB検証、単一オブジェクト形式とfreezeの契約性を追加確認する。
- 現在HEADと基準commitの一致および作業ツリー差分を読み取り専用のgitコマンドで確認する。
