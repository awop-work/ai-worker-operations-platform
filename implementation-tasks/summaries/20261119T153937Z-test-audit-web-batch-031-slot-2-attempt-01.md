# test-audit-web-batch-031 実行Summary

- Task: test-audit-web-batch-031
- Worker: slot-2
- Attempt: 28b24b95-2a36-4912-a3bc-10ad5a5473e6
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:39:37.089Z

## 実行結果

静的監査：テスト宣言16件、登録される実行時テストケース16件。一次分類はA 14件、U 2件、B/C/D/E/F 各0件。ループはいずれも個別テストを登録せず、1ケース内で複数入力を検証する。実行はしていない。

## 変更Path

- なし

## 検証

- 静的確認：対象5ファイル、package.json、CI workflow、tsconfig、関連要件・実装: 完了。テスト・外部接続は依頼に従い実行せず。

## Findings

- 報告（未検証）: 実行経路：package.json:16-17 はトップレベルの dist-test/tests/*.test.js を npm test で実行し、.github/workflows/ci.yml:59-71 は npm run check の後、ネストされた *.test.js を find で収集して実行する。したがって task-creation の2ファイルは前者、task-comments の3ファイルは後者の対象。いずれも先行チェック・コンパイル成功が前提であり、実行結果やCI成功を確認したわけではない。Dの根拠となる恒常的に満たされない条件は確認できない。実行状況とテスト価値は別軸であり、重複し得る。
- 報告（未検証）: tests/task-comments/api.test.ts:39 — A：sequence の null、空、01、257桁を拒否し、body の null、空、先頭空白、4001文字、NULを拒否。sequence 0 と絵文字4000個の組を受理し、返却sequenceを検査。入力ループ9反復は1登録。
- 報告（未検証）: tests/task-comments/api.test.ts:50 — A：スラッシュを含むproject/task IDの同一オリジンURLエンコード、GET結果のsequence順、author ID、POST DTO、CSRF token、作成結果のtask IDを検査するAPI境界。
- 報告（未検証）: tests/task-comments/api.test.ts:98 — A：別taskのレスポンスをscope mismatchとして拒否し、空白コメントのPOSTを呼ばず入力エラーにする。2つの独立した境界を1ケースで検査。
- 報告（未検証）: tests/task-comments/api.test.ts:122 — A：POST 503を安全なTASK_COMMENT_UNAVAILABLEへ変換。名前にあるretryable自体や実際の再試行はこのケースでは検査しない。
- 報告（未検証）: tests/task-comments/api.test.ts:139 — A：GET失敗の 400→REQUEST_INVALID、403→ACCESS_DENIED、404→NOT_FOUND、500→UNAVAILABLE を検査。4反復は1登録で、POST 503とはメソッド・入力が異なる。
- 報告（未検証）: tests/task-comments/api.test.ts:153 — A：authorDisplayNameの保持と、旧レスポンスでフィールド欠落時のnull互換を検査。後方互換のため欠落を単に不要と判断しない。
- 報告（未検証）: tests/task-comments/interaction.integration.test.ts:175 — A：空白と絵文字4001個をPOSTせず、個別エラーと入力保持、ラベル・submit属性・aria状態を観測。ロジック単体とはUI境界と観測結果が異なる。
- 報告（未検証）: tests/task-comments/interaction.integration.test.ts:217 — A：送信中の重複抑止、disabled/loading、POST失敗後の下書き保持、再試行、成功時の追記と入力クリアを観測。サーバ側の冪等性は証明しない。
- 報告（未検証）: tests/task-comments/interaction.integration.test.ts:269 — A：GET失敗、再読込中の状態、再取得成功後のempty表示と入力再有効化を検査。
- 報告（未検証）: tests/task-comments/interaction.integration.test.ts:308 — A：読み込み済み・新規投稿の両方で表示名を見せ、内部IDを見せないことを検査。
- 報告（未検証）: tests/task-comments/interaction.integration.test.ts:330 — A：名前欠落時の代替表示と内部author ID非表示を検査。前ケースの名前ありとは異なる入力。
- 報告（未検証）: tests/task-comments/logic.test.ts:8 — A：Unicode code pointによる絵文字4000個の受理と4001個のTOO_LONGを比較。UI側の4001拒否とは4000受理と戻り値が異なる。
- 報告（未検証）: tests/task-creation-access.test.ts:90 — U：true/falseのサーバ許可結果に対する作成リンク・他リンク不在・件数を検査。反復のラベルはViewer false、Member without role false、Admin without role false、Member with role true、Admin with role trueだが、実際に渡すのはbooleanだけでrole自体を検査しない。現行 requirements/02-project-access.md:83-89 と requirements/09-interface-and-artifacts.md:71 は専用追加Roleを不要とし、古いラベル／想定との不整合がある一方、許可結果に応じた表示自体は有用。互換条件を確認せずケース全体をFにしない。
- 報告（未検証）: tests/task-creation-access.test.ts:112 — A：許可取得が未解決の間、作成リンクを表示しないことを検査。表示制御はサーバ認可の代替ではない。
- 報告（未検証）: tests/task-creation-access.test.ts:119 — U：VIEWER false/true、MEMBER false/true、PROJECT_ADMIN false/trueの6組と、403、別project IDに対するfail-closedおよび要求先を検査。現行固定Role要件とenabled=falseのMember/Admin想定に緊張があるが、失敗時・scope不一致・移行互換を同時に含むため全体をFと断定できない。src/app/project-settings/project-settings-api.ts:1524-1532 では現在もこの読取経路が存在。
- 報告（未検証）: tests/task-creation-navigation.test.ts:44 — A：/requests と /requests/request-1 の2入力で、エンコード済projectのTaskリンク、ラベル、aria-current、旧Requestリンク不在を検査。2反復は1登録。
- 報告（未検証）: 根拠：requirements/09-interface-and-artifacts.md:69 はコメントの時系列表示、投稿者、入力制限、失敗と再試行を要求する。古いTicket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-23-C0-task-creation-entry.md:40,56 は専用Role由来の仕様を示すが、現行要件との整合・移行を要確認。
- 報告（未検証）: B/Eの認定なし：別テストと同一の入力境界・観測結果・故障を確認できず、実境界の高コスト重複も特定していない。C/Fもケース全体の根拠不足。基準コミット5583733c9cd364f7ea29028c2b09e6de6e3f7992は依頼の提示値であり、現在HEADとの差異は独立検証していない。

## Follow-up

- task-creation-access.test.ts の旧専用Role前提と現行固定Role要件について、API契約・移行互換の正本を照合し、Uの2ケースを再分類する。
