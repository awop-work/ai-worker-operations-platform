# test-audit-protocol-batch-004 実行Summary

- Task: test-audit-protocol-batch-004
- Worker: slot-1
- Attempt: d80cda7d-1cee-477f-a1a4-989eacffaa63
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:40:53.061Z

## 実行結果

静的調査の結果、test宣言は17件、登録される実行時テストも17件です。内訳はA:17、B:0、C:0、D:0、E:0、F:0、U:0。各テスト内の複数アサーションやループは別のnode:testケースを登録しません。Aは各ケースに少なくとも一つ固有の公開契約検出があるという分類であり、ケース内の全アサーションが固有という意味ではありません。実行状態と価値は別軸で重なり得ますが、実行はしていません。

## 変更Path

- なし

## 検証

- 静的読取: 対象2テスト、package.json、.github/workflows/ci.yml、要件および対象Ticket: 完了。テスト実行・CI実行結果の確認は行っていません。

## Findings

- 報告（未検証）: 実行経路: package.json:60-65 のnpm testはbuildと型テスト成功後、tests/*.test.tsをnode --testで実行します。.github/workflows/ci.yml:3-8,16-39はPRとmainへのpushでself-hosted macOS ARM64上のnpm testを指定します。runner可用性、先行手順の成功、実際のCI実行結果は未確認であり、実行不能を示すDの根拠はありません。
- 報告（未検証）: 要件上の背景: requirements/02-project-access.md:125-133 は削除の最終確認、安全な拒否、最後の管理者保護等を要求します。implementation-tasks/04-workflow/tickets/AWOP-04-13-P5-approved-plan-impact-contract.md:27 はPlannedTaskImpactの共有型と閉じたparserを要求します。これらのテスト自体はサーバー認可や実際のstale拒否、原子的削除を証明しません。
- 報告（未検証）: tests/planned-task-impact.test.ts:21 A — public parser matches CP identifiers, access modes, operation text and JSON documents: 正常値の等価性、deep freeze、元入力からの独立、READと512文字、記号付きID、__proto__データ保持を確認。公開parserの受入・不変性を検出。
- 報告（未検証）: tests/planned-task-impact.test.ts:40 A — closed impact and Evidence records reject absent, extra and foreign fields: 全draftフィールドの欠落、異常root、余分・symbol・別project・不正mode/evidence、各文字列フィールドの不正値、ID中の空白を拒否。閉じた公開入力境界。
- 報告（未検証）: tests/planned-task-impact.test.ts:58 A — state rejects non-JSON, cyclic and denormalized reference arrays: before/after双方で非JSON、cycle、疎配列、独自prototype、非正規化参照配列を拒否し、共有された非循環参照を受理。
- 報告（未検証）: tests/planned-task-impact.test.ts:73 A — descriptor-only parsing rejects getters and hooks without invoking them: root/evidence/state/arrayのgetter、toJSON、iteratorを拒否し呼出回数0を確認、revoked proxyも拒否。公開入力からの副作用と例外漏れの境界。
- 報告（未検証）: tests/planned-task-impact.test.ts:95 A — combined states enforce depth, value and encoded byte bounds: 深さ・値数・エンコードbyte数の上限直下受理と超過拒否、マルチバイト・escape・追加値を確認。
- 報告（未検証）: tests/project-removal-contract.test.ts:45 A — Project deletion and participant removal requests keep confirmation snapshots: 両操作の識別子、確認名・期待versionとfreezeを確認。削除確認requestの公開形状。
- 報告（未検証）: tests/project-removal-contract.test.ts:61 A — validation errors are built-in Errors with safe field details: 空projectIdに対するError名と安全な固定フィールドメッセージを検出。他の包括的拒否テストは同じ具体的メッセージを要求しない。
- 報告（未検証）: tests/project-removal-contract.test.ts:68 A — confirmation reads expose current project and membership versions: 両snapshotのversionとfreeze、およびsnapshotからrequestへのversion・対象名の変換を検出。実際のserver照合は対象外。
- 報告（未検証）: tests/project-removal-contract.test.ts:110 A — results expose success and safe rejection reasons without internal details: project成功、最後の管理者拒否、project busy拒否、message不在とfreezeを確認。
- 報告（未検証）: tests/project-removal-contract.test.ts:140 A — result binding rejects cross-project, cross-participant, and operation mismatches: 正常binding受理とproject・participant・operation不一致の固定エラーを確認。participant不一致は同一テスト内で重複しています。
- 報告（未検証）: tests/project-removal-contract.test.ts:169 A — JSON boundaries distinguish validation failures from malformed JSON: request/result/snapshotそれぞれについてserializeとdeserializeのvalidation errorと、malformed JSONのserialization errorを区別。
- 報告（未検証）: tests/project-removal-contract.test.ts:183 A — snapshot input exceptions cannot impersonate validation failures: validation風の例外を投げるsnapshot Proxyが汎用安全エラーに変換されることを確認。
- 報告（未検証）: tests/project-removal-contract.test.ts:193 A — Proxy traps cannot leak exceptions from parsing or serialization: request/result/snapshotでget・getOwnPropertyDescriptorの例外をparse/serialize両方で隠し、revoked proxyのserializeも検査。
- 報告（未検証）: tests/project-removal-contract.test.ts:222 A — Proxy failures retain the original validation boundaries: requestのgetPrototypeOf・ownKeysおよび特定フィールドget、snapshotのprojectName getに対してserializeが安全な汎用エラーを返すことを検査。:193と一部重複するがprototype/ownKeys境界は異なる。
- 報告（未検証）: tests/project-removal-contract.test.ts:253 A — stale versions, invalid confirmation input, forbidden fields, and unknown versions fail closed: 不正version、負のversion、確認名・ID・余分な操作/パス、snapshot不正、操作に不適切なreasonを拒否。負値の形式検証であり、現行状態とのstale比較ではない。
- 報告（未検証）: tests/project-removal-contract.test.ts:331 A — request and result JSON round trips preserve the strict contract: participant requestとFAILED/RETRY_REQUIRED resultのserialize/deserializeをparse結果と比較。malformed JSON拒否は:169にもあるが、正常round tripは別境界。
- 報告（未検証）: tests/project-removal-contract.test.ts:354 A — confirmation snapshot JSON round trips preserve only safe fields: participant snapshotの正常round tripをparse結果と比較。malformed JSON拒否は:169と重複。安全でない余分なフィールドをこのテスト自体は入力していない。
- 報告（未検証）: ループ展開: planned-task-impact:40はdraftの9キー、異常root等11入力、4フィールド×7値を同一テスト内で検査。:58は非JSON等13状態にnodeIds/map_node_ids/EDGE-IDS/mapEdgeIds/evidenceIds/taskIds/mapVersionIdsの7状態を加えbefore/afterに適用。:73はroot/evidenceとstate/array/hook/iteratorの6入力。:95の深さループはfixture生成のみ。これらは動的なtest登録ではない。
- 報告（未検証）: ループ展開: project-removal-contract:140は3種の不一致、:169はrequest/result/snapshotの3組、:193は同3種×get/getOwnPropertyDescriptorの2 trapと各revoked proxy、:222はgetPrototypeOf/ownKeysの2 trap、:253は不正request10件と不正snapshot4件を同一テスト内で検査。動的test登録はなく、生成テスト名・登録パラメータはありません。
- 報告（未検証）: 代替テストの探索: tests内の対象parser/serializer名検索では対象2ファイルのみが一致。全リポジトリおよびconsumerの意味的に等価な別表現まで証明していないため、部分重複をtest全体のBと断定していません。高コストな実境界反復や廃止済み互換契約を示す根拠もありません。
- 報告（未検証）: baseline: 提供された開始時git statusは先頭commitが81074acと報告し、指定baselineの短縮形と一致します。独立したgit確認は行っておらず、その後の変更の有無は未確認です。

## Follow-up

- なし
