# test-case-audit2-web-dashboard-api-logic 実行Summary

- Task: test-case-audit2-web-dashboard-api-logic
- Worker: slot-1
- Attempt: db866ab3-5009-4d02-8c88-bcf9a757b741
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T17:01:51.011Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定38宣言を判定した。製品経路を通らない自己完結の検査と、近い表示・フィルターテストで代替できる検査は削除可とした。リポジトリへの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/project-dashboard/api.test.ts|227|残す|Task応答に閲覧不可Artifactが混在すると、表示可能な成果物と判断情報の欠落・混入が利用者に影響する|src/app/project-dashboard/project-dashboard-api.ts:988,1094; tests/project-dashboard/render.integration.test.tsx:1068; spec/requirements/09-interface-and-artifacts.md:61,230: 判定済み
- CASE|tests/project-dashboard/api.test.ts|255|残す|Artifactの閲覧可否が不正な型で返ると、表示可否を誤認する可能性がある|src/app/project-dashboard/project-dashboard-api.ts:988,1139; tests/project-dashboard/api.test.ts:227: 判定済み
- CASE|tests/project-dashboard/api.test.ts|263|残す|不正なDraft PR URLまたは別Projectの参照を受け取ると、危険なリンクや誤った成果物へ誘導する|src/app/project-dashboard/project-dashboard-api.ts:994; src/app/project-dashboard/project-dashboard.tsx:1167; tests/project-dashboard/logic.test.ts:61: 判定済み
- CASE|tests/project-dashboard/api.test.ts|282|残す|実際の承認投影にEvidenceが含まれるとき、解析失敗や余分なデータの保持により承認画面が利用できない、または不要な情報を渡す|src/app/project-dashboard/project-dashboard-api.ts:691,1117; tests/project-dashboard/render.integration.test.tsx:1172: 判定済み
- CASE|tests/project-dashboard/api.test.ts|313|残す|TaskのEvidenceから補完できず承認Evidenceも不完全な場合、根拠のない判断情報を受理する恐れがある|src/app/project-dashboard/project-dashboard-api.ts:691,736; tests/project-dashboard/api.test.ts:282: 判定済み
- CASE|tests/project-dashboard/api.test.ts|322|残す|DashboardとTaskにMapが同時に返る場合、どちらかの解析が失敗すると初期化状態や基準Mapを表示できない|src/app/project-dashboard/project-dashboard-api.ts:1094,1173; spec/requirements/09-interface-and-artifacts.md:65: 判定済み
- CASE|tests/project-dashboard/api.test.ts|341|残す|確認済み応答がselectedCandidate形式のとき、候補と必要Evidenceを復元できなければ確認結果を正しく表示できない|src/app/project-dashboard/project-dashboard-api.ts:970,1143; tests/project-dashboard/api.test.ts:387: 判定済み
- CASE|tests/project-dashboard/api.test.ts|373|残す|確認Snapshotの識別子が不正な応答を受理すると、検証対象の一致を誤認する恐れがある|src/app/project-dashboard/project-dashboard-api.ts:970,1143; spec/requirements/12-acceptance-scenarios.md:179: 判定済み
- CASE|tests/project-dashboard/api.test.ts|387|残す|統合確認の送信で最新Task version、候補、EvidenceまたはCSRFが欠けると、確認操作が失敗する|src/app/project-dashboard/project-dashboard-api.ts:1274,1291; spec/requirements/12-acceptance-scenarios.md:179: 判定済み
- CASE|tests/project-dashboard/api.test.ts|437|残す|CSRFを取得できない状態で統合確認を試みる場合、適切な失敗とPOST抑止が必要になる|src/app/project-dashboard/project-dashboard-api.ts:219,1291; tests/project-dashboard/api.test.ts:387: 判定済み
- CASE|tests/project-dashboard/api.test.ts|467|残す|Project一覧が401または403を返すとき、認証関連の失敗として分類できなければ利用者に適切な復帰を促せない|src/app/project-dashboard/project-dashboard-api.ts:1308; tests/project-dashboard/api.test.ts:558: 判定済み
- CASE|tests/project-dashboard/api.test.ts|485|残す|Project作成時に入力名、CSRF、応答のProjectが食い違うと作成や作成後の遷移が失敗する|src/app/project-dashboard/project-dashboard-api.ts:1311; tests/project-dashboard/api.test.ts:387: 判定済み
- CASE|tests/project-dashboard/api.test.ts|530|削除可|例外のmessageに投げるgetterを合成した検査であり、通常のBrowser API応答や製品側で生成するErrorからこの条件に至る経路を確認できない|src/app/project-dashboard/project-dashboard-api.ts:98,259; tests/project-dashboard/api.test.ts:538: 判定済み
- CASE|tests/project-dashboard/api.test.ts|538|残す|通常のErrorや未知のコードをDashboard固有エラーと誤認すると、誤った復帰案内を出す|src/app/project-dashboard/project-dashboard-api.ts:98; src/app/project-dashboard/project-dashboard.tsx:1236; tests/project-dashboard/api.test.ts:558: 判定済み
- CASE|tests/project-dashboard/api.test.ts|543|残す|API処理中に既知コードを持つ例外が発生したとき、余分なプロパティを引き継ぐと内部情報が後続処理に渡る|src/app/project-dashboard/project-dashboard-api.ts:259; tests/project-dashboard/api.test.ts:538: 判定済み
- CASE|tests/project-dashboard/api.test.ts|558|残す|統合確認の取得が拒否・競合・Evidence不足などで失敗すると、誤った分類は必要な復帰操作の案内を妨げる|src/app/project-dashboard/project-dashboard-api.ts:265,1282; src/app/project-dashboard/project-dashboard.tsx:1236: 判定済み
- CASE|tests/project-dashboard/api.test.ts|571|残す|DashboardまたはTask取得で通信失敗や予期しない例外が起きたとき、失敗が失われると画面側がエラーを扱えない|src/app/project-dashboard/project-dashboard-api.ts:1336; tests/project-dashboard/api.test.ts:558: 判定済み
- CASE|tests/project-dashboard/api.test.ts|590|残す|Task取得応答が要求と異なるProjectを指す場合、そのまま表示すると別ProjectのTaskを対象画面に混入させる|src/app/project-dashboard/project-dashboard-api.ts:1340; src/app/project-dashboard/project-dashboard.tsx:341; tests/project-dashboard/logic.test.ts:89: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|61|残す|Draft PRのURLに認証情報、クエリ、不一致の番号などが含まれると、不適切な外部リンクへ誘導する|src/app/project-dashboard/project-dashboard-logic.ts:393; src/app/project-dashboard/project-dashboard.tsx:1167; tests/project-dashboard/api.test.ts:263: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|78|削除可|公開状態のラベルが空になると一覧を判読できないが、7状態の具体的な表示は画面テストで確認されている|src/app/project-dashboard/project-dashboard-logic.ts:1018; tests/project-dashboard/render.integration.test.tsx:302; spec/requirements/09-interface-and-artifacts.md:52: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|84|削除可|別ProjectのTaskが一覧に混入すると誤表示になるが、同じ関数を通る検索テストが同一Projectと別Projectの両方を確認する|src/app/project-dashboard/project-dashboard-logic.ts:1431,1439; tests/project-dashboard/logic.test.ts:89: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|89|残す|検索語や状態フィルターを使う場合、対象Taskの欠落や別ProjectのTask混入が一覧の判断を誤らせる|src/app/project-dashboard/project-dashboard-logic.ts:1439; src/app/project-dashboard/project-dashboard.tsx:1072: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|115|残す|状態フィルターの選択肢と実際の状態がずれると、該当Taskを絞り込めなくなる|src/app/project-dashboard/project-dashboard-logic.ts:1,1031,1439; tests/project-dashboard/render.integration.test.tsx:302: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|123|残す|本人ID欠落、他人への割当て、終端状態を誤って扱うと、Dashboard概要に他人のTaskや不要なTaskが現れる|src/app/project-dashboard/project-dashboard-logic.ts:1455; src/app/project-dashboard/project-dashboard.tsx:992; spec/requirements/09-interface-and-artifacts.md:48: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|144|削除可|WAITINGとDONEのラベル誤りは状態の誤認につながるが、同じ具体的ラベルを画面テストが確認している。この宣言は不在の内部工程を検査していない|src/app/project-dashboard/project-dashboard-logic.ts:1018; tests/project-dashboard/render.integration.test.tsx:302: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|149|残す|承認、Map、操作状態のコードを表示用に変換できないと、利用者が状態や判断理由を理解できない|src/app/project-dashboard/project-dashboard-logic.ts:778,848,1058; spec/requirements/09-interface-and-artifacts.md:54,59,65: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|165|削除可|テスト内で作成した固定オブジェクト自身のキーを調べるだけで、製品の投影や表示を通らず、製品の漏えい回帰を検出できない|tests/project-dashboard/logic.test.ts:165; tests/project-dashboard/render.integration.test.tsx:1213; spec/requirements/09-interface-and-artifacts.md:63: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|193|残す|Cancel後の整理失敗時に固定タイトルや操作名が変わると、利用者が失敗と復旧手順を識別しにくくなる|src/app/project-dashboard/project-dashboard-logic.ts:882; tests/project-dashboard/render.integration.test.tsx:1213; spec/requirements/09-interface-and-artifacts.md:63: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|201|残す|受領可能、待機、操作状態不明、終端のいずれかを誤判定すると、着手可否や解除条件を誤って案内する|src/app/project-dashboard/project-dashboard-logic.ts:1301; src/app/project-dashboard/project-dashboard.tsx:1828; spec/requirements/09-interface-and-artifacts.md:73: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|257|残す|Runner、Artifact、Evidence、検証結果の状態が表示用に変換されないと、Task Detailの状況を理解しにくくなる|src/app/project-dashboard/project-dashboard-logic.ts:1359; spec/requirements/09-interface-and-artifacts.md:56,61: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|268|残す|CLI判断待ち、接続不能、失効、配送失敗などの解除条件を取り違えると、利用者が誤った再開操作を取る|src/app/project-dashboard/project-dashboard-logic.ts:1177,1210; src/app/project-dashboard/project-dashboard.tsx:1895; spec/requirements/04-workflow.md:79,116: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|320|残す|統合確認前にSnapshot、Remote Commit、Evidence、Runner状態が変わると、古い前提のまま確認操作を案内する恐れがある|src/app/project-dashboard/project-dashboard-logic.ts:256,275; spec/requirements/12-acceptance-scenarios.md:179,183: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|397|残す|確認状態や候補の消失、選択不可、対象変更が再取得時に発生すると、別の対象に対する確認を送信する恐れがある|src/app/project-dashboard/project-dashboard-logic.ts:275; tests/project-dashboard/logic.test.ts:320: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|425|残す|統合確認とMap承認が存在するときの一覧化や選択解除が壊れると、必要な判断を見落とす、または選択を戻せない|src/app/project-dashboard/project-dashboard-logic.ts:960,990; src/app/project-dashboard/project-dashboard.tsx:1829; tests/project-dashboard/logic.test.ts:449: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|449|削除可|Map一致時の承認非表示と不一致時の表示は利用者に必要だが、両条件を実際の画面表示で確認する代替がある|src/app/project-dashboard/project-dashboard-logic.ts:644,657; tests/project-dashboard/render.integration.test.tsx:1172,1203; spec/requirements/12-acceptance-scenarios.md:149: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|462|残す|Evidence欠落、Mapの更新、RETURNに必要な情報の不足時に送信を許すと、古い内容や不完全な差戻しを送る|src/app/project-dashboard/project-dashboard-logic.ts:663,684; src/app/project-dashboard/project-dashboard.tsx:1324,1349: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|510|残す|承認送信時の整形でRETURNのEvidenceや理由が欠落・変質すると、差戻し内容が意図と異なる|src/app/project-dashboard/project-dashboard-logic.ts:574,684; tests/project-dashboard/logic.test.ts:462: 判定済み
- CASE|tests/project-dashboard/logic.test.ts|541|残す|複数の不備が同時にある承認で拒否理由の優先順位が変わると、利用者に現在必要な復帰操作を誤案内する。getterの短絡検査自体は通常のフォーム入力を表さない|src/app/project-dashboard/project-dashboard-logic.ts:684; src/app/project-dashboard/project-dashboard.tsx:1203,1324; tests/project-dashboard/logic.test.ts:462: 判定済み

## Findings

- 報告（未検証）: 削除可は6宣言: api.test.ts の530、logic.test.ts の78、84、144、165、449。
- 報告（未検証）: 残すは32宣言。各判定は指定された固定コミットのテスト、製品経路、関連要件または近い代替テストとの照合に基づく。
- 報告（未検証）: logic.test.ts:541 のgetter短絡部分は通常のフォーム入力を表さないが、同じ宣言には利用者向け拒否理由の優先順位の検証も含まれるため、宣言全体は残す判定とした。

## Follow-up

- なし
