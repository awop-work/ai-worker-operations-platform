# test-case-audit2-web-settings 実行Summary

- Task: test-case-audit2-web-settings
- Worker: slot-3
- Attempt: 082373e1-8595-44bd-90df-d72f9cd5427d
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-18T16:03:30.823Z

## 実行結果

固定コミットと対象73宣言の位置を確認し、一部の削除可否を判定した。残りはテスト本体、製品経路、代替ケースの観測点の照合が不足しているため未判定とした。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git rev-parse --verify bf75211f7c29143edc6ad84e885b56c76a5d126a^{commit}: HEADと指定コミットが一致。
- CASE|tests/project-settings/api.test.ts|52|残す|hasAnalysisResultのtrue・falseの保持と非boolean拒否が壊れると、解析結果の表示判断に不正値や誤値が渡る|src/app/project-settings/project-settings-api.ts:453、796: テスト本体とパーサーを照合。
- CASE|tests/project-settings/api.test.ts|122|残す|Runner接続状態の組合せ検証または設定画面への非公開が壊れると、不整合な応答を受理するか不要なRunner情報を公開する|src/app/project-settings/project-settings-api.ts:498、796: 全組合せの受理・拒否と返却値を確認。
- CASE|tests/project-settings/api.test.ts|85,223,276,298,317,338,368|未判定|設定応答の整合性、読み取り先、拒否・障害分類、fetch設定の各故障時に代替ケースが同じ結果を観測するか未確認|src/app/project-settings/project-settings-api.ts:395、533、796、1324: 対象行を確認。各本体と代替入口の完全な照合が必要。
- CASE|tests/project-settings/api.test.ts|416,440,466,496,531,572,593,613,639,765,789,857,892,949,988,1035|未判定|メンバー・招待・権限・自動化・リポジトリ・Project削除の入力、送信内容、競合や拒否の観測が失われる影響と代替ケースの一致が未確認|src/app/project-settings/project-settings-api.ts:650、705、1285、1324: 対象宣言を確認。個々の送信・応答観測と代替ケースの比較が必要。
- CASE|tests/project-settings/api.test.ts|1050,1070,1077,1090,1108,1132|未判定|解除APIの送信と応答検証、エラー分類、待機中の早期失敗、フォールバック通信が壊れた場合の代替観測が未確認|tests/project-settings/api.test.ts:1050、1070、1077、1090、1108、1132、src/app/project-settings/project-settings-api.ts:1324: 1050行は行頭に空白があるtest宣言であることも確認。各ケースの製品経路と代替を追加照合する必要がある。
- CASE|tests/project-settings/render.integration.test.ts|268,284,298,317,345,436,460,488,549,600|未判定|設定アクセス、読み込み失敗、メンバー・招待操作やキーボード操作が壊れたときの表示・操作結果を他ケースが代替するか未確認|tests/project-settings/render.integration.test.ts:268、284、298、317、345、436、460、488、549、600: 対象宣言を確認。各テスト本体と対応コンポーネントの照合が必要。
- CASE|tests/project-settings/render.integration.test.ts|652,733,788,808,885,956,1014|未判定|Project削除・メンバー削除の確認、バージョン変更、画面切替、最後の管理者やフォーカスの故障に対する観測重複が未確認|tests/project-settings/render.integration.test.ts:652、733、788、808、885、956、1014: 対象宣言を確認。製品側の条件分岐と代替観測点を確認する必要がある。
- CASE|tests/project-settings/render.integration.test.ts|1052,1084,1101,1184,1206,1232,1265,1316,1365,1391,1456,1494,1525|未判定|設定表示、登録、保存・再取得の順序、画面離脱後の古い応答、削除確認中の状態変化が壊れた場合の各観測点と代替入口が未確認|tests/project-settings/render.integration.test.ts:1052、1084、1101、1184、1206、1232、1265、1316、1365、1391、1456、1494、1525: 対象宣言を確認。非同期の順序と観測結果をケースごとに照合する必要がある。
- CASE|tests/project-settings/render.integration.test.ts|1596,1636,1651,1685,1720,1765|未判定|リポジトリ解除の確認・再試行・古い応答、参加者の役割表示、ブランチ検証失敗時の入力保持を代替ケースが観測するか未確認|tests/project-settings/render.integration.test.ts:1596、1636、1651、1685、1720、1765: 対象本体を確認したが、対応する実装分岐と代替ケースの照合が不足。
- CASE|tests/project-settings/render.integration.test.ts|1739|残す|無効なリポジトリが設定画面に表示される、またはブランチ確認の案内が消えると利用者が連携状態を誤認する|tests/project-settings/render.integration.test.ts:1739、src/app/project-settings/project-settings-logic.ts:380: view生成から画面描画までの観測を確認。logic.test.ts:63は画面上の案内を観測しない。
- CASE|tests/project-settings/logic.test.ts|23|残す|通常ProjectとDemo Projectの自動化初期値または3設定の対応が変わると設定画面の初期値案内が誤る|src/app/project-settings/project-settings-logic.ts:76、126: 定数とテストの期待値を照合。
- CASE|tests/project-settings/logic.test.ts|37|残す|権限一覧にない操作が有効扱いになると、画面が操作可能と誤表示する|src/app/project-settings/project-settings-logic.ts:333、352、398: 欠落操作の正規化と権限判定を照合。最終認可はControl Planeが担当する。
- CASE|tests/project-settings/logic.test.ts|52|未判定|リポジトリ未取得が空一覧と混同される、またはRunner情報がviewに露出する故障について、別ケースで同じ初期状態を観測するか未確認|src/app/project-settings/project-settings-logic.ts:352、380: 実装と観測値は確認したが、代替ケースの比較が不足。
- CASE|tests/project-settings/logic.test.ts|63|残す|有効・無効リポジトリが混在するときに無効項目が残る、または入力配列が変更される故障を検出する|src/app/project-settings/project-settings-logic.ts:380、tests/project-settings/render.integration.test.ts:1739: 画面テストは表示を観測するが、入力配列の非変更は観測しない。
- CASE|tests/project-settings/logic.test.ts|79|残す|無効項目だけの応答を未取得と誤認する、または空一覧にできない故障を検出する|src/app/project-settings/project-settings-logic.ts:380: available状態と空配列の双方を観測することを確認。

## Findings

- 報告（未検証）: 対象はapi.test.ts 31件、render.integration.test.ts 37件、logic.test.ts 5件の計73件。上記CASE行に全対象行を記載した。
- 報告（未検証）: 削除可または統合後削除可と判断できる候補は、今回の照合範囲では確認できていない。未判定は削除可能という意味ではない。

## Follow-up

- 未判定の各宣言について、本体の入力・操作・assertionを対応する製品分岐と照合し、代替候補のファイル・行・共通入口・観測点を比較する。
