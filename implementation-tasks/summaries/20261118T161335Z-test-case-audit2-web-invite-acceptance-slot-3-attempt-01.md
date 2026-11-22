# test-case-audit2-web-invite-acceptance 実行Summary

- Task: test-case-audit2-web-invite-acceptance
- Worker: slot-3
- Attempt: db9df1d0-4236-4eed-8a52-988fe1e60612
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:13:35.598Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定30宣言を判定した。残す28件、削除可2件。読み取り専用で照合し、テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/invite-acceptance/api.test.ts|16|残す|API client が例外を投げたとき、例外の見かけ上の認証情報を信用すると誤ったログイン画面に誘導する。read と accept の両経路を確認する。|src/app/invite-acceptance/invite-acceptance-api.ts:201、src/app/invite-acceptance/InviteAcceptance.tsx:71: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|54|残す|招待の取得・コード発行・再発行・受諾・辞退でパス、body、CSRF、結果の整形がずれると参加操作が失敗する。再発行時の以前のコード失効にも関わる。|src/app/invite-acceptance/invite-acceptance-api.ts:68、src/app/invite-acceptance/invite-acceptance-api.ts:145、src/app/invite-acceptance/invite-acceptance-api.ts:247、spec:requirements/02-project-access.md:56: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|103|残す|不正な期限を持つ応答を受け入れると不正な招待状態を表示し得る。期限省略時の扱いも正常応答との境界になる。|src/app/invite-acceptance/invite-acceptance-api.ts:60、src/app/invite-acceptance/invite-acceptance-api.ts:68、tests/invite-acceptance/api.test.ts:54: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|114|残す|401、受諾404、送信429、mutation 403 の変換がずれるとログイン、コード訂正、再送制限の復帰先を誤る。|src/app/invite-acceptance/invite-acceptance-api.ts:159、src/app/invite-acceptance/InviteAcceptance.tsx:260、tests/invite-acceptance/api.test.ts:174: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|148|残す|認証済みで CSRF cookie がない場合、本人確認後に CSRF 不足を示し mutation を送らない。未認証の場合とは復帰方法が異なる。|src/app/invite-acceptance/invite-acceptance-api.ts:218、tests/invite-acceptance/api.test.ts:197: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|155|残す|不正な token や空コードで要求を送ると誤った経路への要求や不要な受諾試行が発生する。|src/app/invite-acceptance/invite-acceptance-api.ts:145、src/app/invite-acceptance/invite-acceptance-api.ts:267: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|164|残す|CSRF 不足時の本人確認が403で失敗した場合、ログイン不足や単なる CSRF 不足に置き換えると復帰案内を誤る。辞退要求も送らない。|src/app/invite-acceptance/invite-acceptance-api.ts:168、src/app/invite-acceptance/invite-acceptance-api.ts:218、tests/invite-acceptance/api.test.ts:197: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|174|残す|受諾403で認証不足と CSRF 拒否を区別できないと、それぞれに必要な復帰案内を誤る。実 Browser API client の serverCode 取得も通す。|src/app/invite-acceptance/invite-acceptance-api.ts:193、tests/api-client.test.ts:228: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|188|残す|既存 member の409を使用済み招待と解釈すると、利用者に誤った状態と復帰案内を示す。|src/app/invite-acceptance/invite-acceptance-api.ts:172、src/app/invite-acceptance/invite-acceptance-api.ts:193、src/app/invite-acceptance/invite-acceptance-logic.ts:127: 照合済み
- CASE|tests/invite-acceptance/api.test.ts|197|残す|未ログインかつ CSRF cookie のない新規ブラウザーで4種類の mutation がログイン要求を返さないと、招待の操作を再開できない。本人確認以外を送らないことも確認する。|src/app/invite-acceptance/invite-acceptance-api.ts:218、tests/invite-acceptance/api.test.ts:148、spec:requirements/02-project-access.md:56: 照合済み
- CASE|tests/invite-acceptance/logic.test.ts|13|削除可|固定 OAuth URL の逸脱は実際のログイン画面で検出できる。invitePath は許可範囲の製品コードから呼ばれておらず、この宣言だけで使用されるため、その形式の確認は現行の利用者経路を保護しない。|src/app/invite-acceptance/invite-acceptance-logic.ts:67、src/app/invite-acceptance/InviteAcceptance.tsx:606、tests/invite-acceptance/render.integration.test.ts:207: 照合済み
- CASE|tests/invite-acceptance/logic.test.ts|19|残す|招待状態やエラーの終端状態への変換を誤ると、使用済み等を受諾可能な画面として扱い得る。画面テストは read の一部状態を確認するが、エラーからの変換全体は代替しない。|src/app/invite-acceptance/invite-acceptance-logic.ts:81、src/app/invite-acceptance/InviteAcceptance.tsx:260、tests/invite-acceptance/render.integration.test.ts:571: 照合済み
- CASE|tests/invite-acceptance/logic.test.ts|28|残す|コード誤入力や再送制限時の復帰文が誤ると、失効済みコードの再入力や復帰不能につながる。画面テストは主にエラー見出しと制御状態を確認する。|src/app/invite-acceptance/invite-acceptance-logic.ts:169、tests/invite-acceptance/render.integration.test.ts:536、spec:requirements/02-project-access.md:57: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|207|残す|招待取得が未認証の場合、ログイン先や別タブ設定を誤ると招待を再開しにくくなる。参加前の画面で project 情報を表示しない要件にも関係する。|src/app/invite-acceptance/InviteAcceptance.tsx:606、spec:requirements/02-project-access.md:56、spec:requirements/02-project-access.md:60: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|231|削除可|注入した API が認証エラーに見せた例外を reject するケースだが、製品で使う既定 API の getInvite は例外を UNAVAILABLE に変換して返す。API 側の同じ故障は16行のテストが確認する。|src/app/invite-acceptance/InviteAcceptance.tsx:181、src/app/invite-acceptance/invite-acceptance-api.ts:201、src/app/invite-acceptance/invite-acceptance-api.ts:252、tests/invite-acceptance/api.test.ts:16: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|249|残す|別の招待へ移動後に古い取得応答が到着すると、現在の招待画面が古いログイン要求で上書きされ得る。|src/app/invite-acceptance/InviteAcceptance.tsx:194: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|277|残す|コード送信・再送・受諾の通常経路が壊れると参加できない。再送後の旧コード消去や成功後の画面遷移も確認する。|src/app/invite-acceptance/InviteAcceptance.tsx:277、src/app/invite-acceptance/InviteAcceptance.tsx:327、spec:requirements/02-project-access.md:56: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|334|残す|初回送信失敗後に通常発行を繰り返すと、既に発行された可能性のあるコードから復帰できない。再発行を選ぶ経路を確認する。|src/app/invite-acceptance/InviteAcceptance.tsx:260、src/app/invite-acceptance/InviteAcceptance.tsx:289、tests/invite-acceptance/render.integration.test.ts:370: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|370|残す|初回送信失敗後、再発行が404でコード未作成を示す場合、初回発行へ戻らないと利用者が参加を続けられない。|src/app/invite-acceptance/InviteAcceptance.tsx:307、tests/invite-acceptance/render.integration.test.ts:334: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|407|残す|辞退を選んだだけで確定したり、辞退後に参加成功と表示したりすると、意図しない操作や状態の誤認を招く。|src/app/invite-acceptance/InviteAcceptance.tsx:357、src/app/invite-acceptance/InviteAcceptance.tsx:389、src/app/invite-acceptance/InviteAcceptance.tsx:648: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|438|残す|招待取得の一時障害後に再読込できなければ、利用者は画面内で復帰できない。読込中の支援技術向け状態も確認する。|src/app/invite-acceptance/InviteAcceptance.tsx:439、src/app/invite-acceptance/InviteAcceptance.tsx:590: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|466|残す|受諾404後の再取得で招待が期限切れの場合、コード誤りとして再試行させると利用者に誤った復帰方法を示す。|src/app/invite-acceptance/InviteAcceptance.tsx:349、src/app/invite-acceptance/InviteAcceptance.tsx:365、tests/invite-acceptance/render.integration.test.ts:502: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|502|残す|受諾404後も招待が PENDING の場合、終端扱いすると正しいコードで再試行できない。入力エラーと説明の関連も確認する。|src/app/invite-acceptance/InviteAcceptance.tsx:365、src/app/invite-acceptance/InviteAcceptance.tsx:504、tests/invite-acceptance/render.integration.test.ts:466: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|536|残す|コード誤りや再送上限の際に全操作を無効化すると、手元の有効なコードで受諾できなくなる。再送だけを制限する挙動を確認する。|src/app/invite-acceptance/InviteAcceptance.tsx:445、src/app/invite-acceptance/InviteAcceptance.tsx:519、spec:requirements/02-project-access.md:57: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|571|残す|期限切れ、不正 URL、使用済みの招待で受諾操作を残すと、利用者に実行可能な招待だと誤認させる。|src/app/invite-acceptance/InviteAcceptance.tsx:138、src/app/invite-acceptance/InviteAcceptance.tsx:639、spec:requirements/02-project-access.md:54: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|607|残す|終端状態の通知領域が読み上げや focus の対象でなくなると、状態変更を支援技術利用者が把握しにくい。|src/app/invite-acceptance/InviteAcceptance.tsx:100、src/app/invite-acceptance/InviteAcceptance.tsx:218: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|626|残す|参加操作領域や辞退確認ダイアログの名前・説明の関連が失われると、支援技術利用者が現在の操作と確認内容を把握しにくい。|src/app/invite-acceptance/InviteAcceptance.tsx:453、src/app/invite-acceptance/InviteAcceptance.tsx:552: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|651|残す|辞退確認を Escape で閉じられない、または閉じた後の focus が戻らないと、キーボード利用者が操作位置を見失う。|src/app/invite-acceptance/InviteAcceptance.tsx:244、src/app/invite-acceptance/InviteAcceptance.tsx:408: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|689|残す|辞退確認中に Tab または Shift+Tab で focus がダイアログ外へ逃げると、モーダルの操作順序が壊れる。|src/app/invite-acceptance/InviteAcceptance.tsx:408、src/app/invite-acceptance/InviteAcceptance.tsx:552: 照合済み
- CASE|tests/invite-acceptance/render.integration.test.ts|735|残す|受諾時に session が切れた場合、ログイン案内と再読込による復帰がなければ招待を続行できない。取得時の未認証とは別の状態遷移を通る。|src/app/invite-acceptance/InviteAcceptance.tsx:260、src/app/invite-acceptance/InviteAcceptance.tsx:327、src/app/invite-acceptance/InviteAcceptance.tsx:606、tests/invite-acceptance/render.integration.test.ts:207: 照合済み

## Findings

- 報告（未検証）: 指定の30宣言を各1回報告した。削除可とした2件は、既存の代替テストと製品経路を照合した。
- 報告（未検証）: 指定された tests/invite-acceptance/interaction.integration.test.ts は固定コミットの作業ツリーに存在しなかった。対象ディレクトリの残るテストと製品コードを比較した。
- 報告（未検証）: 判定は静的調査による。実アプリ、既存DB、外部サービスへの接続、およびテスト実行は行っていない。

## Follow-up

- なし
