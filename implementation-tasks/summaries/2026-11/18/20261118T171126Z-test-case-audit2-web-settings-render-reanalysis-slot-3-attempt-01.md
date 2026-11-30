# test-case-audit2-web-settings-render-reanalysis 実行Summary

- Task: test-case-audit2-web-settings-render-reanalysis
- Worker: slot-3
- Attempt: dc605bda-ab43-4dc1-8f18-f7fccbd0a6c9
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T17:11:26.148Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定36宣言を判定した。残す33件、統合後削除可2件、削除可1件。統合は必要な観測を移した後に限る。読み取り専用で調査し、テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 固定コミットと一致。
- CASE|tests/project-settings/render.integration.test.ts|268|残す|MemberまたはViewerが設定画面を開いた際、管理内容が表示されると利用者に誤った操作可能性を示す。認可自体はServerが担う。|src/app/project-settings/project-settings.tsx:260、tests/project-settings/render.integration.test.ts:277: 比較: 317はViewerのみで、Memberを対象に含まない。
- CASE|tests/project-settings/render.integration.test.ts|284|残す|設定取得失敗時にエラーと再読み込み入口が消えると、利用者が復帰方法を見失う。|src/app/project-settings/project-settings.tsx:246、tests/project-settings/render.integration.test.ts:293: 取得失敗の描画を確認。クリック後の再取得成功までは本ケースでは検証していない。
- CASE|tests/project-settings/render.integration.test.ts|298|統合後削除可|Admin画面の見出し、参加者と未設定状態が消えると設定場所や状態が分からない。権限一覧などの非表示は317、状態表示は1052と近い。|tests/project-settings/render.integration.test.ts:306、tests/project-settings/render.integration.test.ts:324、tests/project-settings/render.integration.test.ts:1052: 削除前に1052へ見出し・参加者の表示と必要な非表示の観測を移し、317側の権限一覧非表示と照合する。
- CASE|tests/project-settings/render.integration.test.ts|317|統合後削除可|Adminで参加者や招待入口が消える、またはViewerに管理内容が見えると管理操作や案内に影響する。|tests/project-settings/render.integration.test.ts:325、tests/project-settings/render.integration.test.ts:268、tests/project-settings/render.integration.test.ts:345: 削除前にAdminの参加者・招待入口と招待詳細非表示の観測を345へ移し、Viewer拒否は268で維持する。
- CASE|tests/project-settings/render.integration.test.ts|345|残す|役割変更や招待発行の応答待ち・再取得が壊れると、重複送信や古い参加者表示につながる。|src/app/project-settings/project-settings.tsx:673、src/app/project-settings/project-settings.tsx:727、tests/project-settings/render.integration.test.ts:403: API契約だけを検査するtests/project-settings/api.test.ts:639では画面遷移を代替できない。
- CASE|tests/project-settings/render.integration.test.ts|436|残す|役割の変更なしとAPI未接続時を区別できないと、不要なエラーや招待失敗の誤案内が出る。|src/app/project-settings/project-settings.tsx:700、src/app/project-settings/project-settings.tsx:727、tests/project-settings/render.integration.test.ts:447: 345の成功経路とは条件が異なる。
- CASE|tests/project-settings/render.integration.test.ts|460|残す|空メールまたは送信中の再操作で招待要求が送られると不要な要求や重複発行が起きる。|src/app/project-settings/project-settings.tsx:727、tests/project-settings/render.integration.test.ts:475: 345は送信中表示を確認するが、空入力と再送の両条件を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|488|残す|招待ダイアログでTab循環、Escapeまたはフォーカス復帰が壊れるとキーボード利用者が操作を継続しにくい。|src/app/project-settings/project-settings.tsx:470、tests/project-settings/render.integration.test.ts:531: 削除ダイアログのキーボード検証とは別の実装経路。
- CASE|tests/project-settings/render.integration.test.ts|549|残す|招待の競合時にダイアログ内の再試行案内や再送が壊れると、発行できなかった招待から復帰できない。|src/app/project-settings/project-settings.tsx:159、tests/project-settings/render.integration.test.ts:589: 600は一般失敗の文言と再試行で、競合の分岐を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|600|残す|招待の一般失敗が設定保存の失敗として表示される、または再試行できないと、利用者が対象操作と復帰方法を誤認する。|src/app/project-settings/project-settings.tsx:159、tests/project-settings/render.integration.test.ts:640: 549の競合応答とは異なる失敗分岐。
- CASE|tests/project-settings/render.integration.test.ts|652|残す|Project削除で確認段階や正式名称の完全一致が崩れると、誤操作を防ぐ最終確認が機能しない。|src/app/project-settings/project-removal.tsx:209、src/app/project-settings/project-removal.tsx:345、requirements/02-project-access.md:129: 二段階の操作と入力条件を画面で検証。
- CASE|tests/project-settings/render.integration.test.ts|733|残す|削除確認後にProjectが変更された場合、確認時Versionを保持せず送信すると別状態への削除を試み、競合も利用者に伝わらない。|src/app/project-settings/project-removal.tsx:248、tests/project-settings/render.integration.test.ts:778、requirements/02-project-access.md:129: 652の通常確認と異なる並行更新の経路。
- CASE|tests/project-settings/render.integration.test.ts|788|残す|削除APIが接続されていないとき操作可能または成功と表示すると、実際には削除できない状態を誤認する。|src/app/project-settings/project-removal.tsx:292、tests/project-settings/render.integration.test.ts:799、requirements/02-project-access.md:131: 通常のサーバー拒否とは異なる未接続条件。
- CASE|tests/project-settings/render.integration.test.ts|808|残す|削除要求中にProjectを切り替えた後、旧入力や旧結果が新Projectに表示されると対象を誤認する。|src/app/project-settings/project-removal.tsx:170、tests/project-settings/render.integration.test.ts:851: 1456は設定取得・保存の応答であり、Project削除の状態を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|885|残す|最後の管理者の削除確認または通常の参加者削除後の一覧更新が壊れると、禁止理由や最新の参加者状態が分からない。|src/app/project-settings/project-settings.tsx:777、src/app/project-settings/project-settings.tsx:826、requirements/02-project-access.md:133: 1525は確認中の状態変化を扱い、通常成功後の一覧更新を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|956|残す|参加者削除の確認後に対象が変更された際、確認時の対象とVersionを保てなければ利用者が確認した状態と異なる削除を試みる。|src/app/project-settings/project-settings.tsx:777、src/app/project-settings/project-settings.tsx:826、tests/project-settings/render.integration.test.ts:1001: APIの送信形式だけを検証するtests/project-settings/api.test.ts:789では画面の確認から競合表示までを代替できない。
- CASE|tests/project-settings/render.integration.test.ts|1014|残す|最後の管理者で確認ボタンが無効な場合、初期フォーカスがダイアログ外に残るとキーボード操作が迷子になる。|src/app/project-settings/project-removal.tsx:42、tests/project-settings/render.integration.test.ts:1046: 1494の通常ダイアログ操作とは無効な確認ボタンという条件が異なる。
- CASE|tests/project-settings/render.integration.test.ts|1052|残す|カテゴリへの移動先や取得状態が表示されないと、設定場所や未取得状態を利用者が判別できない。|src/app/project-settings/project-settings.tsx:1074、tests/project-settings/render.integration.test.ts:1065: 298の単一画面の状態表示よりナビゲーションを広く検証する。
- CASE|tests/project-settings/render.integration.test.ts|1084|残す|Repository一覧の取得が失敗しても接続フォームが消えると、新しい接続を開始できない。|src/app/project-settings/project-settings.tsx:304、src/app/project-settings/project-settings.tsx:1010、tests/project-settings/render.integration.test.ts:1094: 1101は通常状態での登録成功であり、取得不能時を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|1101|残す|URL登録後の要求や設定再取得が壊れると、接続操作が反映されず利用者が結果を確認できない。|src/app/project-settings/project-settings.tsx:318、tests/project-settings/render.integration.test.ts:1145、tests/project-settings/api.test.ts:531: APIテストはHTTP契約を検証するが、フォーム操作と成功後の画面更新を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|1184|残す|ProjectまたはAPIをAからB、再びAに切り替えると古い設定上書きが復活し、現在値を誤表示する。|src/app/project-settings/project-settings.tsx:1129、src/app/project-settings/project-settings.tsx:1205、tests/project-settings/render.integration.test.ts:1197: 1456は切替前に保留中のGET応答を検証し、既存の上書き値の復活とは条件が異なる。
- CASE|tests/project-settings/render.integration.test.ts|1206|残す|設定再取得と自動化保存が競合し公開順序が崩れると、古い値が新しい操作結果を上書きする。|src/app/project-settings/project-settings.tsx:1205、tests/project-settings/render.integration.test.ts:1222: 1365とは要求の完了順と観測する値が異なる。
- CASE|tests/project-settings/render.integration.test.ts|1232|残す|画面離脱後に保持されたコールバックや保存完了が追加GETを開始すると、不要な旧スコープ処理が走る。|src/app/project-settings/project-settings.tsx:1129、tests/project-settings/render.integration.test.ts:1258: 1456は既に開始したGETの公開抑止を扱う。
- CASE|tests/project-settings/render.integration.test.ts|1265|残す|参加者削除の確認取得・削除・更新中にスコープを離れた場合、旧結果が新画面やフォーカスに反映されると対象や完了を誤認する。|src/app/project-settings/project-settings.tsx:638、src/app/project-settings/project-settings.tsx:647、tests/project-settings/render.integration.test.ts:1303: 808はProject削除、1456は設定GETの別経路。
- CASE|tests/project-settings/render.integration.test.ts|1316|残す|自動化設定の保存成功後のGET失敗やVersion競合で、保存済み値を失う、または再試行に古いVersionを使うと設定状態を誤認する。|src/app/project-settings/project-settings.tsx:138、tests/project-settings/render.integration.test.ts:1342、tests/project-settings/render.integration.test.ts:1357: 要件の独立した設定操作に対応する。requirements/12-acceptance-scenarios.md:157
- CASE|tests/project-settings/render.integration.test.ts|1365|残す|保存中に新しい再取得が始まった際、古い保存が追加GETを起動すると新しい結果の公開順を乱し得る。|src/app/project-settings/project-settings.tsx:1205、tests/project-settings/render.integration.test.ts:1380: 1206の公開順の確認に加え、不要な追加入力読み取りを検証する。
- CASE|tests/project-settings/render.integration.test.ts|1391|残す|参加者削除を閉じて開き直した際に旧確認結果が後着する、または失敗後の再試行で確認対象が変わると、誤った対象や状態を示す。|src/app/project-settings/project-settings.tsx:647、src/app/project-settings/project-settings.tsx:777、tests/project-settings/render.integration.test.ts:1414: 956のVersion競合と異なり、同一画面内の再オープンと応答逆転を扱う。
- CASE|tests/project-settings/render.integration.test.ts|1456|残す|設定更新のGETがProjectやAPIのA-B-A切替後に完了すると、古い設定が現在の画面を上書きし得る。|src/app/project-settings/project-settings.tsx:1129、tests/project-settings/render.integration.test.ts:1456: 1232の離脱後に新しいGETを開始しない条件とは異なる。unmount後の表示は観測できない点に留意。
- CASE|tests/project-settings/render.integration.test.ts|1494|残す|参加者の削除確認を別対象で開き直した際に旧対象が残る、または閉じた後のフォーカスが誤ると対象を誤認し操作を続けにくい。|src/app/project-settings/project-settings.tsx:777、src/app/project-settings/project-removal.tsx:42、tests/project-settings/render.integration.test.ts:1512: 1391は同一対象の再オープンであり、対象切替とフォーカス復帰を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|1525|残す|確認中に管理者一覧が取得不能または最後の管理者に変化したとき、削除可能性や理由を誤表示すると不適切な送信や操作不能につながる。|src/app/project-settings/project-settings.tsx:826、tests/project-settings/render.integration.test.ts:1542、requirements/02-project-access.md:133: 885の初期状態での最後の管理者とは異なり、確認後の状態変化と回復を検証する。
- CASE|tests/project-settings/render.integration.test.ts|1596|残す|Repository連携解除の確認・キャンセル・重複防止・成功後更新が壊れると、意図しない解除や古い一覧表示につながる。|src/app/project-settings/repository-disconnection.tsx:68、tests/project-settings/render.integration.test.ts:1610: API契約テストtests/project-settings/api.test.ts:1050はダイアログと操作順を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|1636|残す|実行中Taskなどで連携解除が拒否された際、理由や再試行可能な確認が消えると、未解除の状態から復帰できない。|src/app/project-settings/repository-disconnection.tsx:68、tests/project-settings/render.integration.test.ts:1645: 1651は解除成功後の一覧更新失敗であり、解除自体の拒否を代替しない。
- CASE|tests/project-settings/render.integration.test.ts|1651|残す|連携解除は成功したが一覧取得が失敗した際、解除自体を再送すると重複操作となり、エラーが残れば回復状態を誤認する。|src/app/project-settings/repository-disconnection.tsx:52、tests/project-settings/render.integration.test.ts:1675: 1636の解除失敗とは異なる段階と復帰操作。
- CASE|tests/project-settings/render.integration.test.ts|1685|残す|連携解除中にAPI交換やunmountが起きた後、旧成功が更新や成功表示を起こすと現在の画面に無関係な結果が混入する。|src/app/project-settings/repository-disconnection.tsx:34、tests/project-settings/render.integration.test.ts:1712: 1265は参加者削除の独立した状態管理であり代替しない。
- CASE|tests/project-settings/render.integration.test.ts|1720|削除可|参加者Roleの表示位置や重複配置だけが変わっても、対象Roleの識別と変更操作が残れば利用者の管理操作は成立する。|tests/project-settings/render.integration.test.ts:1727、tests/project-settings/render.integration.test.ts:399、src/app/project-settings/project-settings.tsx:886: 345は名前を含むラベルによる役割選択と変更を確認する。名前の隣という配置と下段に複製しないことを必須とする根拠は確認した要件にない。
- CASE|tests/project-settings/render.integration.test.ts|1765|残す|登録先のデフォルトブランチが見つからない場合、入力消失や成功表示が起きると未接続を接続済みと誤認し、修正も難しくなる。|src/app/project-settings/project-settings.tsx:318、tests/project-settings/render.integration.test.ts:1781: 1101は登録成功経路であり、特定エラーと入力保持を代替しない。

## Findings

- 報告（未検証）: 判定は要求された36宣言を各1回記載した。対象外の1739行は件数に含めていない。
- 報告（未検証）: 要件参照のrequirements/は指定されたspecリポジトリの相対パス。実装とテストの参照はwebリポジトリの相対パス。
- 報告（未検証）: 検証はソースの静的照合であり、ブラウザ実行や実App、DB、外部サービスへの接続は行っていない。

## Follow-up

- なし
