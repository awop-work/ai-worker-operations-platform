# test-case-audit2-web-request-contract-approval 実行Summary

- Task: test-case-audit2-web-request-contract-approval
- Worker: slot-3
- Attempt: c3186505-2330-4752-ab15-f77cabbf1aae
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T17:14:24.456Z

## 実行結果

指定された35宣言を判定した。33宣言は残し、2宣言は削除可能と判断した。固定コミットは現在のHEADと一致し、作業ツリーはクリーンだった。読み取り専用調査であり、テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -e bf75211f7c29143edc6ad84e885b56c76a5d126a^{commit}; git status --short: 指定コミットとHEADの一致、作業ツリーがクリーンであることを確認。
- CASE|tests/request-contract-approval.test.ts|52|残す|取下げ状態と取下げ前状態の不整合を受け入れると、非公開Requestの表示状態を誤る。Request Centerは別のパーサー経路であり代替しない。|src/app/request-contract-approval-api.ts:159; src/app/request-contract-approval-logic.ts:363; tests/request-center/api.test.ts:193: 判定済み
- CASE|tests/request-contract-approval.test.ts|99|削除可|Proxyのgetter読み取り順と途中例外は通常のJSON応答では発生せず、同じ不正な取下げ状態の拒否は52行で観測される。読み取り順を変えても応答と画面への影響はない。|tests/request-contract-approval.test.ts:52; src/app/request-contract-approval-api.ts:159; src/browser/api-client.ts:80: 判定済み
- CASE|tests/request-contract-approval.test.ts|131|残す|approvalKindまたはapprovalCycleを含む応答で再承認サイクルを失うと、画面の承認案内が誤る。両フィールドの優先順位もこの経路で確認する。|src/app/request-contract-approval-api.ts:175; src/app/request-contract-approval-logic.ts:346: 判定済み
- CASE|tests/request-contract-approval.test.ts|158|残す|会話応答のメッセージまたは未回答質問が変換時に失われると、Requesterが会話と質問を確認できない。|src/app/request-contract-approval-api.ts:218; src/app/request-contract-approval-api.ts:300; src/app/request-contract-approval.tsx:1006: 判定済み
- CASE|tests/request-contract-approval.test.ts|204|残す|未回答質問の欠落、不正な回答方法、重複IDや不正日時を受け入れると、回答先や表示順を正しく決められない。|src/app/request-contract-approval-api.ts:278; src/app/request-contract-approval-api.ts:300; src/app/request-contract-approval.tsx:1012: 判定済み
- CASE|tests/request-contract-approval.test.ts|222|残す|複数質問から選択して回答した後、誤ったIDを送る、または再取得しないと、回答対象と画面の未回答状態がずれる。|src/app/request-contract-approval.tsx:763; src/app/request-contract-approval.tsx:770; src/app/request-contract-approval.tsx:1012: 判定済み
- CASE|tests/request-contract-approval.test.ts|299|残す|回答操作前の再取得で質問が回答済みに変わった場合、古い質問への送信や誤った成功表示を防ぐ。|src/app/request-contract-approval.tsx:763; tests/request-contract-approval.test.ts:222: 判定済み
- CASE|tests/request-contract-approval.test.ts|400|残す|取得処理が認可エラーを装う例外で失敗した場合、非公開の例外内容を返さず障害として扱う。getterは注入手段だが、例外をcatchする製品経路は実在する。|src/app/request-contract-approval-api.ts:902; tests/request-center/api.test.ts:35: 判定済み
- CASE|tests/request-contract-approval.test.ts|502|残す|詳細取得が失敗して再読み込みする際、エラーからloadingを経て正常画面に復帰できないと、利用者は作業を続けられない。|tests/request-contract-approval.test.ts:513; src/app/request-contract-approval.tsx:636: 判定済み
- CASE|tests/request-contract-approval.test.ts|536|残す|本人以外に非公開Requestが返った場合の画面表示を抑える。これはServer認可の代替ではなく、画面側の追加防御である。|src/app/request-contract-approval-logic.ts:379; src/app/request-contract-approval.tsx:639; requirements/02-project-access.md:89: 判定済み
- CASE|tests/request-contract-approval.test.ts|542|残す|本人以外または承認待ち以外で承認操作を有効にすると、利用者に実行可能と誤認させる。最終判断はServerが行う。|src/app/request-contract-approval-logic.ts:388; src/app/request-contract-approval-api.ts:967; requirements/02-project-access.md:89: 判定済み
- CASE|tests/request-contract-approval.test.ts|560|残す|再取得時に契約が変更または消失した場合、古い契約の承認送信を防ぐ。1097行の画面テストは変更IDを扱うがnullを扱わない。|src/app/request-contract-approval-logic.ts:411; src/app/request-contract-approval.tsx:856; tests/request-contract-approval.test.ts:1097: 判定済み
- CASE|tests/request-contract-approval.test.ts|591|残す|承認直前にRequestのID、version、状態または契約version番号が変化した場合、古い表示に基づく送信を止める。|src/app/request-contract-approval-logic.ts:411; src/app/request-contract-approval-logic.ts:420; src/app/request-contract-approval.tsx:856: 判定済み
- CASE|tests/request-contract-approval.test.ts|610|残す|質問への回答でCookie由来のCSRF値、回答種別、質問IDまたは送信先が誤ると、正しい回答を保存できない。|src/app/request-contract-approval-api.ts:926; tests/request-contract-approval.test.ts:222: 判定済み
- CASE|tests/request-contract-approval.test.ts|650|残す|質問IDのない追加入力を回答として送ると、通常メッセージとして受け付けられない。610行は質問ID付きの別分岐を検証する。|src/app/request-contract-approval-api.ts:926; tests/request-contract-approval.test.ts:610: 判定済み
- CASE|tests/request-contract-approval.test.ts|665|残す|CSRF Cookieがないときに送信すると、利用者に不必要な失敗を生じさせる。別APIの同種テストはこの送信経路を通らない。|src/app/request-contract-approval-api.ts:926; tests/request-center/api.test.ts:145: 判定済み
- CASE|tests/request-contract-approval.test.ts|708|残す|Request詳細に付随するPlan、controlState、再承認情報を落とすと、計画と待機状態の表示が誤る。|src/app/request-contract-approval-api.ts:638; src/app/request-contract-approval-api.ts:850; src/app/request-contract-approval-logic.ts:305: 判定済み
- CASE|tests/request-contract-approval.test.ts|737|残す|Request取得の503と会話送信の409を誤分類すると、待機理由や競合時の案内が誤る。409の応答本文から具体的な競合理由を推測しないことも確認する。|src/app/request-contract-approval-api.ts:819; src/app/request-contract-approval-api.ts:902; src/app/request-contract-approval-api.ts:926: 判定済み
- CASE|tests/request-contract-approval.test.ts|762|残す|Plan取得または見直しでURL、CSRF、期待version、応答を誤ると、計画を表示できないか、意図した版の見直しを依頼できない。|src/app/request-contract-approval-api.ts:1008; src/app/request-contract-approval-api.ts:1020; requirements/02-project-access.md:85: 判定済み
- CASE|tests/request-contract-approval.test.ts|818|残す|承認後にPlanがまだ作成されていない正常応答をエラー扱いすると、待機中の画面を表示できない。|src/app/request-contract-approval-api.ts:677; tests/request-contract-approval.test.ts:1160: 判定済み
- CASE|tests/request-contract-approval.test.ts|828|残す|Planの404、見直しの403、Plan経路の503を誤分類すると、アクセス喪失やサービス障害を別の状態として案内する。|src/app/request-contract-approval-api.ts:819; src/app/request-contract-approval-api.ts:1008; src/app/request-contract-approval-api.ts:1020: 判定済み
- CASE|tests/request-contract-approval.test.ts|865|削除可|会話送信の409は本文のエラー種別に関係なく同じCONFLICTに写像される。737行が同一送信経路のDUPLICATE本文で具体的理由を推測しないことを確認し、共通マッパーに本文別分岐はない。|tests/request-contract-approval.test.ts:737; src/app/request-contract-approval-api.ts:819; src/app/request-contract-approval-api.ts:926: 判定済み
- CASE|tests/request-contract-approval.test.ts|881|残す|承認POSTの409を根拠なく古い契約と解釈すると、実際には別の競合である利用者に誤案内する。会話送信の737行とは操作経路が異なる。|src/app/request-contract-approval-api.ts:819; src/app/request-contract-approval-api.ts:967; tests/request-contract-approval.test.ts:737: 判定済み
- CASE|tests/request-contract-approval.test.ts|901|残す|replyPendingを落とす、または文字列を真偽値として受け入れると、応答待ち状態の表示が誤る。|src/app/request-contract-approval-api.ts:319; src/app/request-conversation-state.ts:32: 判定済み
- CASE|tests/request-contract-approval.test.ts|913|残す|再読込後に回答済み質問が消える、または再選択可能になると、会話履歴と回答対象を誤認する。222行は回答直後の別経路。|src/app/request-contract-approval.tsx:1006; tests/request-contract-approval.test.ts:222: 判定済み
- CASE|tests/request-contract-approval.test.ts|937|残す|回答済みと未回答に同じIDが含まれる、または回答済みデータが壊れている場合、表示と選択を矛盾なく決められない。|src/app/request-contract-approval-api.ts:308; src/app/request-contract-approval.tsx:1012: 判定済み
- CASE|tests/request-contract-approval.test.ts|972|残す|新しいRepository評価を落とす、または評価のない既存契約を拒否すると、承認判断に必要な情報が失われるか既存契約を確認できない。|src/app/request-contract-approval-api.ts:387; src/app/request-contract-approval.tsx:209: 判定済み
- CASE|tests/request-contract-approval.test.ts|982|残す|不正なRepository評価や受入条件への範囲外参照を受け入れると、変更対象と判断根拠の表示が誤る。|src/app/request-contract-approval-api.ts:387; src/app/request-contract-approval.tsx:209: 判定済み
- CASE|tests/request-contract-approval.test.ts|996|残す|仕様確認時にRepository名、判断理由、変更範囲や受入条件が欠けると、Requesterが内容を判断できない。表示だけで承認や対象変更を起こさないことも確認する。|src/app/request-contract-approval.tsx:209; tests/request-contract-approval.test.ts:1013; requirements/07-conflict-and-gates.md:94: 判定済み
- CASE|tests/request-contract-approval.test.ts|1026|残す|Repository名の取得が拒否された場合、内部IDを代用表示せず、取得不能を示しながら判断理由を表示する必要がある。|src/app/request-contract-approval.tsx:209; tests/request-contract-approval.test.ts:1026: 判定済み
- CASE|tests/request-contract-approval.test.ts|1046|残す|旧形式の契約でRepository名が取得できる場合とできない場合に、内部IDや非表示範囲を出さず変更対象を示す。1026行は評価付き契約の別経路。|tests/request-contract-approval.test.ts:1026; tests/request-contract-approval.test.ts:1046; src/app/request-contract-approval.tsx:209: 判定済み
- CASE|tests/request-contract-approval.test.ts|1072|残す|Repository名を別Projectの設定から取得したり、アクセス拒否を成功扱いしたりすると、仕様確認で誤った名前を表示する。|src/app/request-contract-approval-api.ts:897; tests/request-contract-approval.test.ts:1082: 判定済み
- CASE|tests/request-contract-approval.test.ts|1097|残す|明示的な承認クリック前に承認する、または表示後に更新された契約を承認すると、Requesterの判断と異なる契約が送信される。|src/app/request-contract-approval.tsx:845; src/app/request-contract-approval-logic.ts:420; requirements/07-conflict-and-gates.md:94: 判定済み
- CASE|tests/request-contract-approval.test.ts|1125|残す|承認前の再取得でアクセスを失った場合、画面に残る非公開会話を消し、承認送信を止める必要がある。|tests/request-contract-approval.test.ts:1125; src/app/request-contract-approval.tsx:845: 判定済み
- CASE|tests/request-contract-approval.test.ts|1160|残す|初回承認または再承認後、Plan到着を追跡できないと、作成済みタスクが待機画面から現れない。両サイクルの案内も異なる。|tests/request-contract-approval.test.ts:1160; src/app/request-contract-approval-logic.ts:305; src/app/request-contract-approval.tsx:884: 判定済み

## Findings

- 報告（未検証）: 削除可能と判断した99行は、通常のJSONでは生じないプロパティ読み取り順の固定に依存する。取下げ状態の受理・拒否は52行で引き続き確認できる。
- 報告（未検証）: 削除可能と判断した865行の会話409は、737行の同一経路の409と共通マッパーで代替される。承認POSTの881行は別経路として残す。

## Follow-up

- なし
