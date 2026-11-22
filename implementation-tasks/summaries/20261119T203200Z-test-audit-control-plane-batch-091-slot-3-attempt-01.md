# test-audit-control-plane-batch-091 実行Summary

- Task: test-audit-control-plane-batch-091
- Worker: slot-3
- Attempt: 99abbdb9-96f5-446c-a202-190c248da17b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:32:00.027Z

## 実行結果

静的監査: 対象ファイルの test 宣言は10件、実行時登録も10件。一次分類は A=8、C=1、U=1、B/D/E/F=0。ループはテスト登録ではなく各テスト内の複数入力を検査する。Aは列挙した検出境界についての判断であり、全リポジトリに同等検査が存在しないことの完全な証明ではない。実行状態と価値分類は重なり得るため別々に扱う。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、CI workflow、package.json、コンパイラ設定、テスト探索・除外処理、関連実装と要件・C6 ticket: 完了。テスト実行・ビルド・外部接続は依頼に従い未実施。

## Findings

- 報告（未検証）: 基準: coordinator提示の 926772ffe2e8b13644de942190671860012db6c7。実HEADの独立検証はしておらず、提示された開始時の履歴には先頭 926772f が見える。後続変更の証拠は確認していない。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 の check は PR と手動実行で npm run check を実行し、package.json:43-45,51-53 と tsconfig.control-plane-tests.json:69 が対象をコンパイル・通常テストへ含める。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-122 はコンパイル済み .test.js を探索し実行する。database-gate-test-paths.ts:11-13,126-153 の除外は integration パス限定で本 unit は除外されない。ビルド・先行ステップ成功を前提とした静的な実行経路で、CIの実績や成功は未確認。skip/条件付き登録は対象内にない。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:38 — A — Taskless Draft accepts a closed semantic proposal linked to an analyzed Code Graph node。allowTaskless 入力で意味Nodeと解析済みファイルの IMPLEMENTS 関係を受理し、返された関係の完全な値を比較。仕様 requirements/08-maps.md:32-46,64-66 と C6 ticket:12-14,48 の入口を守る。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:54 — A — initial semantic proposals reject path-derived, unresolved, duplicate, and Task-bound input。1登録内で feature:src/index.ts、file:missing.ts、重複Node の3入力と、別assertの taskId 指定を各々 invalid error で拒否。形式、参照整合、Taskless 境界を検出。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:69 — A — Draft edits cannot change the semantic proposal or Code Graph structure。initialImpact 追加と node.objectId 変更の2入力を assertDraftStructureUnchanged が拒否。既存の tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:330-334 は unresolvedCalls の変更を拒否するが同じ semantic 提案や objectId 入力ではなく、全体を B とする根拠にならない。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:83 — A — initial Impact carry-forward keeps retained relationships and distinguishes relation kinds。同じ端点で提案済み IMPLEMENTS のみを除き DOCUMENTS を保持、意味Node間 RELATED_TO とコード間 IMPORTS を保持、消失Nodeへの辺を除外する結果を完全比較。参照保持は C6 ticket:44,48 に対応。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:103 — A — stored semantic proposals tolerate JSONB member ordering while retaining exact structure。再帰的なオブジェクトキー順変更後も Draft が等価にパースされ、提案 responsibility の不一致は拒否。保存データ互換性と意味改変防止の2挙動を同一登録で検査。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:119 — A — initial Impact rejects an invalid restore generation before any writes。[-1, 1.5, Number.MAX_SAFE_INTEGER + 1, undefined] は invariant error、0 は snapshot なしで null、計5回の findMany を検査。無効世代の拒否を守るが、タイトルの『read前』ではなく src/control-server/persistence/initial-impact-baseline.ts:77-85 に従い読取後に検証する。mock は全writeを記録しておらず一般的なDB rollbackを証明しない。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:136 — A — Code Graph rejects an invalid restore generation before persistence。[-1, 1.5, undefined] それぞれで applyBaselineInTransaction が invariant error を返すことを検査。空 transaction mock により通常の永続化到達を制限するが、実DBの原子性は証明しない。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:146 — A — initial Impact rejects stale snapshots before further persistence。保存済み restoreGeneration=1n と入力0の不一致が VERSION_CONFLICT となる。src/control-server/persistence/initial-impact-baseline.ts:84-88 の stale 拒否を検出し、実DB race/rollback は検証しない。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:157 — C — initial Impact checks restore generation before Map and Evidence writes。invalidRead=[2,3] でアクセス回数に応じ0から-1に変わる getter を使い、各ケースで invariant error、write配列それぞれ [map-node] / [map-node,map-version]、読取回数を検証。通常の値入力でなく、内部で何回・どの順にプロパティを読むかを固定する mock-order 中心の検査。実transactionのrollback検証ではない。
- 報告（未検証）: tests/unit/awop-04-13-initial-impact-baseline.test.ts:185 — U — initial Impact rejects malformed snapshot identity, nodes and edges。9行の異常snapshot: 別project、null mapVersionId、number型restoreGeneration、null versionNodes、null node status、number型node repositoryId、null node identityKey、null edge relationKind、number型edge evidenceId。各入力に TypeError 'Impact snapshot is invalid.' を期待。src/control-server/persistence/initial-impact-baseline.ts:243-268 の型ガードを検出するが、DB制約・互換データで各異常が到達可能か、独立の安全価値が必要か未確認のため C/F と断定しない。
- 報告（未検証）: 展開: test() は10個すべてトップレベルで静的登録。動的 test 登録は0。内部入力ループは :59-65 が3、:128-131 が4、:139-143 が3、:162-182 が2、:194-211 が9で、さらに :54 の Task-bound と :119 の正常世代、:69 と :103 の複数assertがある。これらは追加の runtime test cases ではない。
- 報告（未検証）: B/E は一致する別テストの入力境界・観測結果・故障の証拠が揃わず未採用。D はCI到達不能または無意味なassertの証拠なし。F は互換性・動的参照を含む到達不能性を立証できず未採用。execution status と価値の重複可能性は分類から除外していない。

## Follow-up

- Uの snapshot 不正行について Prisma schema・既存永続データの移行履歴と外部／動的入力経路を確認し、到達可能性と防御価値を判定する。
- 削除候補を確定する前に A の各挙動について同じ入力・結果・故障を検出する代替テストを照合する。
