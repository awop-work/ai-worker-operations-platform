# test-audit-web-batch-015 実行Summary

- Task: test-audit-web-batch-015
- Worker: slot-3
- Attempt: 308748f5-d945-4c45-b83f-171dd1888bad
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:07:21.897Z

## 実行結果

独立した静的監査の結果、対象2ファイルには8宣言・通常8実行ケースがあり、一次分類はA: 8、B/C/D/E/F/U: 各0。ループはテスト登録を増やさず、1ケース内で2条件を検査する。実行状況とテスト価値は別軸であり、CIでの実行経路は確認したが、実行や成功は確認していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象2ファイル、関連実装・代替テスト、CI・TypeScript設定、requirements/06-task-assignment.md: 完了。テスト実行、CI履歴参照、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 基準: Aは重要な公開境界・利用者フロー等の保持候補として判定し、類似テストが一部のassertionを重複していても、ケース全体の入力境界・観測結果・故障を代替できる証拠がなければBとしない。要件上、他者割当・未割当、受領解除、実行開始後の変更禁止、Viewer制限はspec:requirements/06-task-assignment.md:33-47に記載される。モックUIテストはControl Plane側の認可やatomicityを証明しない。
- 報告（未検証）: A — tests/project-dashboard/task-assignee-api.test.ts:6「assignee API sends scoped payload, expected version, same-origin cookies and CSRF」: readのversion、read/change両方のproject/taskスコープURL、changeのsame-origin credentials、no-store、CSRF、expectedVersionと他者IDのpayloadを確認。tests/task-assignment/api.test.ts:12はselfのpayload・CSRF・credentialsを部分的に重複するが、両URL・cache・他者入力の全境界を検査しないためBではない。
- 報告（未検証）: A — tests/project-dashboard/task-assignee-api.test.ts:20「HTTP conflict guides reloading and unauthorized response explains permissions」: 409の再読み込み案内と403のログイン状態・権限案内を別々に検査。tests/project-dashboard/task-assignee.render.test.tsx:51は409画面を、tests/task-assignment/api.test.ts:146は409 fallbackを部分的に検査するが、403案内は同じ形で代替されない。これはHTTP statusに応じた表示の検査でありサーバー認可の検証ではない。
- 報告（未検証）: A — tests/project-dashboard/task-assignee.render.test.tsx:35「shows receipt release explanation, saves selected assignee once and refreshes task」: loading表示、受領解除・再受領の説明、他者選択、連続submit時の1回のversion付きchange、onSaved 1回、成功表示と選択維持を確認。tests/task-assignment/receipt.interaction.test.ts:42の二重submit防止はself受領が対象で、他者変更時の解除説明を代替しない。サーバー側の解除や冪等性は検証しない。
- 報告（未検証）: A — tests/project-dashboard/task-assignee.render.test.tsx:51「conflict preserves selection and displays feedback below the controls」: changeが409を返したとき選択保持、alert、再読み込み案内とselect後の配置を確認。API単体の409メッセージ検査とはUI状態・配置が異なる。
- 報告（未検証）: A — tests/project-dashboard/task-assignee.render.test.tsx:62「a thrown status-like error cannot impersonate a conflict response」: status=409を持つ例外が返却済みHTTP競合を偽装できず、汎用エラー表示となり例外のprivate detailを表示しないことを検査。正常なHTTP 409とは異なるエラー境界。
- 報告（未検証）: A — tests/project-dashboard/task-assignee.render.test.tsx:73「unchanged assignee cannot resave, while unassignment saves null」: 元の他者担当者は保存不可、未割当を選ぶとnullとversionを送信、成功表示・選択維持、再送抑制を検査。self未受領の場合は異なる仕様でありtests/task-assignment/receipt.interaction.test.ts:42では代替されない。
- 報告（未検証）: A — tests/project-dashboard/task-assignee.render.test.tsx:91「viewer and execution-started task show assignee without editing controls」: 1登録内でdisabledReasonのFORBIDDENとALREADY_STARTEDを順に検査し、どちらも担当者表示とselect・保存ボタン不在を確認。理由別の文言やサーバー側認可は検査しない。2反復は独立したnode:testケースではなく、先の失敗で後の反復は到達しない。
- 報告（未検証）: A — tests/project-dashboard/task-assignee.render.test.tsx:98「late response for previous task does not overwrite the current task」: 旧taskのreadを保留し新taskの表示・選択後に旧応答を解決、選択が新taskのままであることを確認。古い非同期応答の拒否という異なる重要境界。ただし解決後に担当者表示全文を再検証しているわけではない。
- 報告（未検証）: 動的登録: 対象ファイルにtest.eachやループ内test登録はない。tests/project-dashboard/task-assignee.render.test.tsx:92のFORBIDDEN / ALREADY_STARTEDは1登録内の2反復。残りのデータ値はfixtureであり独立ケースではない。
- 報告（未検証）: CI経路: .github/workflows/ci.yml:59-71はnpm run check後、render用コンパイルとdist-test/testsの2階層以上の*.test.js収集を行う。package.json:16-17とtsconfig.test.json:9-14により対象API .tsは最初にコンパイルされ、tsconfig.test-render.json:1-10により対象render .tsxは後でコンパイルされ、両者とも後段のfind対象となる。最初のnpm test自体はルート直下のみ。前段成功等が必要で、CI実行結果や実際の出力は未確認。Dの根拠となる恒常的な実行不能条件は見つかっていない。
- 報告（未検証）: 基準commit 5583733c9cd364f7ea29028c2b09e6de6e3f7992は依頼側が指定した値。提供された開始時git statusは短縮5583733を示すが、現在のHEADや各ファイルのcommit一致は独立検証していない。以降の変更を示す証拠は今回の静的閲覧では見つからなかった。

## Follow-up

- なし
