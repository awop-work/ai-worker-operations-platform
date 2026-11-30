# test-audit-normalize-web-025-033 実行Summary

- Task: test-audit-normalize-web-025-033
- Worker: slot-2
- Attempt: f2b2be27-df84-41cd-9c81-75ecf663fefa
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T03:00:19.755Z

## 実行結果

指定された受理済みWeb報告8件の部分集計。対象19ファイル、宣言150、潜在登録172、報告の一次分類A 145・U 27。B/C/D/E/Fはいずれも報告上0。024・030は未完了のため除外し、リポジトリ全体の完了は主張しない。登録数は実行数ではなく、Uは未確定のまま保持する。

## 変更Path

- なし

## 検証

- 静的読取: 指定8報告、登録ループ、wrapper、package.json、CIおよびtest tsconfig: 集計と主要な生成算術・重複経路を照合。テスト・CI・外部接続は実行していない。

## Findings

- 報告（未検証）: 表記: 以下は各ファイルの「宣言数／潜在登録数、一次分類」。分類は受理済み報告の評価であり、今回全ケースを独立に再評価したものではない。報告パスはすべてspec/implementation-tasks/summaries/以下、ソースパスはweb/以下。
- 報告（未検証）: 025（spec/implementation-tasks/summaries/2026-11/19/20261119T152629Z-test-audit-web-batch-025-slot-2-attempt-01.md:12,24-36）: tests/request-center/logic.test.ts 3/3 A2 U1; tests/request-center/render.integration.test.ts 8/8 A7 U1。内部の5入力は1登録。
- 報告（未検証）: 026（spec/implementation-tasks/summaries/2026-11/19/20261119T152816Z-test-audit-web-batch-026-slot-2-attempt-01.md:12,25-26）: tests/request-contract-approval.test.ts 33/38 A22 U16。
- 報告（未検証）: 027（spec/implementation-tasks/summaries/2026-11/19/20261119T153106Z-test-audit-web-batch-027-slot-1-attempt-01.md:12,24-29,53-61）: tests/request-contract-approval/scope.integration.test.ts 31/36 A31 U5。
- 報告（未検証）: 028（spec/implementation-tasks/summaries/2026-11/19/20261119T153419Z-test-audit-web-batch-028-slot-1-attempt-01.md:12,26-49）: tests/request-impact-analysis-ui.test.ts 12/16 A16; tests/request-impact-analysis.test.ts 3/3 A3; tests/request-message-retry.test.ts 3/4 A4。
- 報告（未検証）: 029（spec/implementation-tasks/summaries/2026-11/19/20261119T153630Z-test-audit-web-batch-029-slot-2-attempt-01.md:12,26-42）: tests/runner-settings/logic.test.ts 7/7 A7; tests/runner-setup/interaction.integration.test.ts 10/10 A9 U1。
- 報告（未検証）: 031（spec/implementation-tasks/summaries/2026-11/19/20261119T153937Z-test-audit-web-batch-031-slot-2-attempt-01.md:12,25-40）: tests/task-comments/api.test.ts 6/6 A6; tests/task-comments/interaction.integration.test.ts 5/5 A5; tests/task-comments/logic.test.ts 1/1 A1; tests/task-creation-access.test.ts 3/3 A1 U2; tests/task-creation-navigation.test.ts 1/1 A1。
- 報告（未検証）: 032（spec/implementation-tasks/summaries/2026-11/19/20261119T154108Z-test-audit-web-batch-032-slot-2-attempt-01.md:12,26-50）: tests/task-finalizer/api.test.ts 7/7 A6 U1; tests/task-finalizer/interaction.integration.test.ts 10/17 A17; tests/task-finalizer/logic.test.ts 1/1 A1。
- 報告（未検証）: 033（spec/implementation-tasks/summaries/2026-11/19/20261119T154231Z-test-audit-web-batch-033-slot-2-attempt-01.md:12,24-29）: tests/task-finalizer/render.integration.test.ts 4/4 A4; tests/unauthenticated-login-redirect.test.ts 2/2 A2。
- 報告（未検証）: 算術確認: 026の外側登録ループは3、2、2、2件で、宣言33に追加2+1+1+1=5、潜在38件。6×16=96は1テスト内部の入力組合せで登録96件ではない（web/tests/request-contract-approval.test.ts:52-76,832-833,997-998,1048-1049,1111-1112）。
- 報告（未検証）: 生成登録の照合: 027は2件と5件のループにより31+1+4=36（web/tests/request-contract-approval/scope.integration.test.ts:264-265,1074-1081）。028のUIは2・2・3件から12+1+1+2=16、ネットワーク障害3入力は単一ケース内（web/tests/request-impact-analysis-ui.test.ts:80-81,95-96,121-122,155-156）。032 interactionは通常6件と4+2+2+3=11件で17、宣言10件から7件増加（web/tests/task-finalizer/interaction.integration.test.ts:327-329,390-391,465-466,521-522）。
- 報告（未検証）: 重複経路: web/tests/request-contract-approval-scope.test.ts:1-6 は027対象をimportするトップレベルwrapperで、追加の独立テスト源ではない。web/package.json:16-17はトップレベルを、web/.github/workflows/ci.yml:59-71はcheck後にネストしたファイルを選ぶため、両段階に到達すれば同一36潜在ケースが別の実行経路で再登録され得る。172はユニークな対象ソース登録数であり、wrapper分を追加しない。CIでの実実行回数や成功は未確認。
- 報告（未検証）: 混合評価・制限: 029のUは手動で旧sessionを終了するため実際のkeyed切替・旧session更新を証明しない一方、新sessionの確認には価値がある（spec/implementation-tasks/summaries/2026-11/19/20261119T153630Z-test-audit-web-batch-029-slot-2-attempt-01.md:39-42）。031のU2は旧role前提と現行要件の緊張とfail-closed等を併せ持つ（同031報告:37-39）。032のUはflat契約と未知フィールド拒否の必要性が混在し、logicのAも個別の未参照候補を含む（同032報告:27,50）。033のAには名前にあるDOM順序等を直接検査しないものがある（同033報告:24）。全体分類から各assertionの有効性を推定しない。
- 報告（未検証）: 実行状況と価値は独立軸。コンパイル対象はweb/tsconfig.test.json:9-14、後段のtsx設定はweb/tsconfig.test-render.json:1-10。先行処理・環境に依存する静的選択可能性は実行・成功の証拠ではない。モック／shimによるUI確認は実ブラウザ、サーバ認可、永続化を証明しない。基準snapshotと現在の作業差分の同一性も独立検証していない。

## Follow-up

- U27について、各報告に記された正式契約と同一入力・観測・故障を検出する代替を照合するまで分類を確定しない。
- 024・030は今回の集計外。未完了報告の再実行・置換や評価変更は行っていない。
