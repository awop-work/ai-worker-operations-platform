# test-case-audit2-web-human-gate 実行Summary

- Task: test-case-audit2-web-human-gate
- Worker: slot-3
- Attempt: e3b6e057-6393-4738-bb0c-fc2f9cfd69c7
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:20:41.473Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定45宣言を判定した。単独で削除可能と判断したものは1件、代替を統合した後に削除可能なものは2件、残り42件は残す。UIテストは同期 hook shim を使うため、ブラウザのスケジューリングやフォーカスの保証にはならない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 指定テスト、近傍テスト、製品経路、requirements の読み取り照合: HEAD は指定コミットと一致。隔離環境の準備やテスト実行は行っていない。指定された tests/human-gates/interaction.integration.test.ts は存在しなかった。
- CASE|tests/human-gates/api.test.ts|80|削除可|403 の一覧取得時にアクセス拒否として表示する分類は157でも実HTTP応答を通して確認され、壊れると権限エラーを誤表示する|tests/human-gates/api.test.ts:157、src/app/human-gates/human-gates-api.ts:354: 削除可
- CASE|tests/human-gates/api.test.ts|87|残す|一覧取得と操作送信時に Project・Gate の URL と CSRF が正しく渡らなければ閲覧や判断の記録が失敗する|src/app/human-gates/human-gates-api.ts:411、tests/human-gates/api.test.ts:117: 残す
- CASE|tests/human-gates/api.test.ts|125|残す|別 Project の Gate が一覧応答に混入すると別スコープの情報や操作対象を表示し得る|src/app/human-gates/human-gates-api.ts:263、src/app/human-gates/human-gates-api.ts:437: 残す
- CASE|tests/human-gates/api.test.ts|133|統合後削除可|操作応答に別 Gate が返る場合は採用してはならないが、result を読む前かどうかは通常の JSON 応答では利用者に見えない。87の操作ケースに別 Gate 応答を INVALID_RESPONSE とする検証を追加すれば代替できる|src/app/human-gates/human-gates-api.ts:476、tests/human-gates/api.test.ts:87: 統合後削除可
- CASE|tests/human-gates/api.test.ts|157|残す|不正 JSON や異常 HTTP 応答の GET・POST で失敗分類が崩れるとアクセス拒否や競合の回復案内が誤る。共通 client の検証だけでは Gate 側の分類を覆わない|src/browser/api-client.ts:52、src/app/human-gates/human-gates-api.ts:354、tests/api-client.test.ts:228: 残す
- CASE|tests/human-gates/api.test.ts|190|残す|一覧に Session 由来 actor がない応答を受け入れると操作可能性を安全に判定できない|src/app/human-gates/human-gates-api.ts:299、src/app/human-gates/human-gates-api.ts:429、src/app/human-gates/human-gates-logic.ts:101: 残す
- CASE|tests/human-gates/api.test.ts|198|残す|未割当や最小の差し戻し情報を含む有効な応答を拒否すると、待機中 Gate 全体を表示できなくなる|src/app/human-gates/human-gates-api.ts:191、src/app/human-gates/human-gates-api.ts:263、tests/human-gates/render.integration.test.ts:398: 残す
- CASE|tests/human-gates/api.test.ts|220|残す|保存された仕様競合の判断対象が adapter で失われると、承認者が推奨・根拠・影響を確認できない|src/app/human-gates/human-gates-api.ts:263、src/app/human-gates/HumanGateJudgment.tsx:225、requirements/12-acceptance-scenarios.md:47: 残す
- CASE|tests/human-gates/api.test.ts|240|残す|CSRF cookie がない状態で判断を送ろうとした際、送信せず再取得を案内できなければ操作が失敗し原因も分からない|src/app/human-gates/human-gates-api.ts:371、src/app/human-gates/human-gates-api.ts:466、src/app/human-gates/HumanGates.tsx:88: 残す
- CASE|tests/human-gates/api.test.ts|267|残す|重複・不正形式・壊れた CSRF cookie を使う送信を避ける分岐は、cookie 欠落の240とは異なる|src/app/human-gates/human-gates-api.ts:386、tests/human-gates/api.test.ts:240: 残す
- CASE|tests/human-gates/api.test.ts|291|残す|表示名補完の成功、dashboard 障害時の継続、別 Project の補完拒否が壊れると名称が誤表示されるか承認一覧が利用不能になる|src/app/human-gates/human-gates-api.ts:442、tests/human-gates/render.integration.test.ts:412、tests/human-gates/render.integration.test.ts:433: 残す
- CASE|tests/human-gates/api.test.ts|320|統合後削除可|一覧取得が例外で失敗した際は UNAVAILABLE とする必要があるが、Proxy の例外から特定文字列を偽装する条件は通常の fetch 経路で現実性が乏しい。通常の getPayload 例外を UNAVAILABLE とする確認を157に追加すれば代替できる|src/app/human-gates/human-gates-api.ts:420、tests/human-gates/api.test.ts:157: 統合後削除可
- CASE|tests/human-gates/logic.test.ts|44|残す|actor 不在・別人・終了済みでは操作を表示せず、現在の承認者には表示する。壊れると操作不能または誤解を招く操作表示になる。最終認可はサーバーが行う|src/app/human-gates/human-gates-logic.ts:101、tests/human-gates/render.integration.test.ts:66、tests/human-gates/render.integration.test.ts:356: 残す
- CASE|tests/human-gates/logic.test.ts|56|残す|サーバーが返さない選択肢を送ろうとすると拒否され、利用者が判断を記録できない。表示側の disabled 検証とは送信判定が異なる|src/app/human-gates/human-gates-logic.ts:121、src/app/human-gates/HumanGates.tsx:628、tests/human-gates/render.integration.test.ts:112: 残す
- CASE|tests/human-gates/logic.test.ts|61|残す|差し戻し時にコメントだけで送信可能な契約が壊れると、存在しない追加必須項目によって判断が止まる|src/app/human-gates/human-gates-logic.ts:142、tests/human-gates/render.integration.test.ts:88: 残す
- CASE|tests/human-gates/logic.test.ts|76|残す|履歴の RESUBMIT が Browser の操作選択肢に混ざると、Supervisor 側の再提出を利用者が誤って送ろうとする|src/app/human-gates/human-gates-logic.ts:1、src/app/human-gates/human-gates-api.ts:263、tests/human-gates/api.test.ts:87: 残す
- CASE|tests/human-gates/logic.test.ts|80|残す|担当解除と担当者指定で有効性が異なり、空の指定先を許すか解除を拒否すると担当変更が失敗する|src/app/human-gates/human-gates-logic.ts:142、src/app/human-gates/HumanGates.tsx:157、tests/human-gates/render.integration.test.ts:675: 残す
- CASE|tests/human-gates/logic.test.ts|98|残す|未割当 Gate を現在の actor が操作可能と判断すると誤った操作 UI を出す。画面検証は表示、これは送信に使う判定を覆う|src/app/human-gates/human-gates-logic.ts:101、src/app/human-gates/HumanGates.tsx:628、tests/human-gates/render.integration.test.ts:398: 残す
- CASE|tests/human-gates/render.integration.test.ts|66|残す|別の承認者が担当する Gate で待機文脈と操作不可理由が見えなければ、閲覧者は判断の所在を誤解する|src/app/human-gates/HumanGates.tsx:113、src/app/human-gates/HumanGates.tsx:293、tests/human-gates/logic.test.ts:44: 残す
- CASE|tests/human-gates/render.integration.test.ts|77|残す|現在の承認者に判断フォームが表示されなければ、Gate を解除するための判断を記録できない|src/app/human-gates/HumanGates.tsx:299、src/app/human-gates/HumanGates.tsx:426: 残す
- CASE|tests/human-gates/render.integration.test.ts|88|残す|差し戻し条件が保存済みの場合に内容が見えない、または不要な追加入力を要求すると再提出の条件を理解できない|src/app/human-gates/HumanGates.tsx:269、tests/human-gates/logic.test.ts:61: 残す
- CASE|tests/human-gates/render.integration.test.ts|112|残す|サーバー提供外の判断選択肢を有効に表示すると利用者は送信可能と誤認する。logic の判定とは実際の表示と必須表示が異なる|src/app/human-gates/HumanGates.tsx:299、src/app/human-gates/human-gates-logic.ts:121、tests/human-gates/logic.test.ts:56: 残す
- CASE|tests/human-gates/render.integration.test.ts|127|残す|判断対象・証跡・履歴・次の操作を表示できなければ承認者が判断材料を確認できない|src/app/human-gates/HumanGates.tsx:215、src/app/human-gates/HumanGates.tsx:237、src/app/human-gates/HumanGates.tsx:426、requirements/09-interface-and-artifacts.md:41: 残す
- CASE|tests/human-gates/render.integration.test.ts|166|残す|仕様競合の比較対象、保存済み根拠、推奨、関連リンクが欠落すると承認者は競合を判断できない|src/app/human-gates/HumanGateJudgment.tsx:225、src/app/human-gates/HumanGateJudgment.tsx:282、requirements/12-acceptance-scenarios.md:47: 残す
- CASE|tests/human-gates/render.integration.test.ts|239|残す|競合投影に推奨や担当役割がない場合に補完を捏造すると、実際に割り当てられていない人や存在しない判断根拠を示す|src/app/human-gates/HumanGateJudgment.tsx:190、src/app/human-gates/HumanGateJudgment.tsx:225、requirements/07-conflict-and-gates.md:94: 残す
- CASE|tests/human-gates/render.integration.test.ts|265|残す|Project Admin への明示的エスカレーションと未割当を区別できなければ、担当先と判断済み状態を誤解する|src/app/human-gates/HumanGateJudgment.tsx:209、src/app/human-gates/HumanGateJudgment.tsx:282、requirements/11-release-plan.md:65: 残す
- CASE|tests/human-gates/render.integration.test.ts|289|残す|文字列の判断対象を表示するとき、エスケープが失われれば内容を HTML として扱い得る。表示しなければ判断理由が失われる|src/app/human-gates/HumanGateJudgment.tsx:319、src/app/human-gates/HumanGateJudgment.tsx:352: 残す
- CASE|tests/human-gates/render.integration.test.ts|302|残す|判断対象と証跡が操作より後に置かれると、承認者が根拠を確認する前に判断しやすい。127は各領域の存在を検証し証跡と操作の順序までは覆わない|src/app/human-gates/HumanGates.tsx:426、tests/human-gates/render.integration.test.ts:127: 残す
- CASE|tests/human-gates/render.integration.test.ts|328|残す|承認画面の主見出しが欠けると、利用者や支援技術が現在の画面を識別しにくい|src/app/human-gates/HumanGates.tsx:498、tests/human-gates/render.integration.test.ts:333: 残す
- CASE|tests/human-gates/render.integration.test.ts|338|残す|複数 Gate がある場合に自分の未処理分が埋もれると、対応が必要な判断を見逃す|src/app/human-gates/HumanGates.tsx:542、src/app/human-gates/HumanGates.tsx:576、requirements/09-interface-and-artifacts.md:58: 残す
- CASE|tests/human-gates/render.integration.test.ts|356|残す|終了済み Gate に操作を出す、または別人担当と説明すると、現在の承認者が状態を誤解する|src/app/human-gates/human-gates-logic.ts:101、src/app/human-gates/HumanGates.tsx:113、tests/human-gates/logic.test.ts:44: 残す
- CASE|tests/human-gates/render.integration.test.ts|369|残す|初回取得失敗時にエラーと再試行が見えなければ、利用者は一覧を復旧できない。623は取得成功後の再取得失敗を扱う|src/app/human-gates/HumanGates.tsx:524、src/app/human-gates/HumanGates.tsx:611、tests/human-gates/render.integration.test.ts:623: 残す
- CASE|tests/human-gates/render.integration.test.ts|383|残す|証跡説明が表示されず内部 ID や版だけが目立つと、承認者は判断材料を理解しにくい。441は別形状の入れ子データを扱う|src/app/human-gates/HumanGates.tsx:215、tests/human-gates/render.integration.test.ts:441: 残す
- CASE|tests/human-gates/render.integration.test.ts|398|残す|担当者未割当の Gate で理由や操作不可が示されなければ、閲覧者は自分が判断できると誤解する|src/app/human-gates/HumanGates.tsx:113、src/app/human-gates/human-gates-logic.ts:101、tests/human-gates/logic.test.ts:98: 残す
- CASE|tests/human-gates/render.integration.test.ts|412|残す|表示名補完がある場合に ID を名称として見せると、判断対象・担当者・遷移先を識別しづらい|src/app/human-gates/human-gates-logic.ts:202、src/app/human-gates/human-gates-logic.ts:220、tests/human-gates/api.test.ts:291: 残す
- CASE|tests/human-gates/render.integration.test.ts|433|残す|表示名が取得できない場合に ID を名前として表示すると、識別子を実際の名前と誤認する。412は名前を取得できた場合を扱う|src/app/human-gates/human-gates-logic.ts:197、tests/human-gates/api.test.ts:291、tests/human-gates/render.integration.test.ts:412: 残す
- CASE|tests/human-gates/render.integration.test.ts|441|残す|入れ子の判断情報に内部メタデータが混在する場合、判断材料を残しつつ不要な ID 等を抑制しなければ内容が読みにくい|src/app/human-gates/HumanGateJudgment.tsx:104、src/app/human-gates/HumanGateJudgment.tsx:319、tests/human-gates/render.integration.test.ts:383: 残す
- CASE|tests/human-gates/render.integration.test.ts|455|残す|判断待ち・再提出・未割当・終了済みの表示が混同されると、担当者が必要な次の行動を誤る|src/app/human-gates/human-gates-logic.ts:172、src/app/human-gates/human-gates-logic.ts:183: 残す
- CASE|tests/human-gates/render.integration.test.ts|559|残す|送信中に新しい一覧が到着してから古い操作が完了すると、古い結果・エラー・再取得が新しい Gate や下書きを上書きし得る|src/app/human-gates/HumanGates.tsx:518、src/app/human-gates/HumanGates.tsx:633: 残す
- CASE|tests/human-gates/render.integration.test.ts|598|残す|Gate 選択後に古いフォーム handler が入力・送信できると、別 Gate の判断として下書きが混入する|src/app/human-gates/HumanGates.tsx:582、src/app/human-gates/HumanGates.tsx:596、src/app/human-gates/HumanGates.tsx:618: 残す
- CASE|tests/human-gates/render.integration.test.ts|623|残す|同一 Project の再取得失敗では前回内容と下書きを保ち、Project 切替では旧情報と旧操作結果を隠さなければ、作業喪失やスコープ混同が起きる|src/app/human-gates/HumanGates.tsx:518、src/app/human-gates/HumanGates.tsx:562、src/app/human-gates/HumanGates.tsx:633: 残す
- CASE|tests/human-gates/render.integration.test.ts|647|残す|競合後の再取得に失敗しても再試行し、最新 version で判断をやり直せなければ古い内容で再送するか操作が停止する|src/app/human-gates/HumanGates.tsx:611、src/app/human-gates/HumanGates.tsx:640: 残す
- CASE|tests/human-gates/render.integration.test.ts|675|残す|同じ submit handler を連続実行すると二重送信し得る。未割当への担当変更では null を正しく送る必要もある|src/app/human-gates/HumanGates.tsx:157、src/app/human-gates/HumanGates.tsx:507、src/app/human-gates/HumanGates.tsx:618: 残す
- CASE|tests/human-gates/render.integration.test.ts|692|残す|一覧の再取得失敗と操作結果が前後して届く場合、最後のエラーや成功を取り違えると利用者が実際の保存結果を誤認する|src/app/human-gates/HumanGates.tsx:490、src/app/human-gates/HumanGates.tsx:524、src/app/human-gates/HumanGates.tsx:640: 残す
- CASE|tests/human-gates/render.integration.test.ts|731|残す|初回読み込み中・空一覧・空一覧取得後の再取得失敗を区別できなければ、未取得を処理対象なしと誤認するか既知の空結果を失う|src/app/human-gates/HumanGates.tsx:473、src/app/human-gates/HumanGates.tsx:518、tests/human-gates/render.integration.test.ts:369: 残す

## Findings

- 報告（未検証）: api.test.ts:80 は api.test.ts:157 の実 HTTP 403 ケースで代替される。
- 報告（未検証）: api.test.ts:133 は別 Gate 応答の拒否を api.test.ts:87 に移してから削除する。result の読み取り順を固定する assertion は代替不要と判断した。
- 報告（未検証）: api.test.ts:320 は通常の一覧取得例外を UNAVAILABLE とする確認を api.test.ts:157 に追加してから削除する。
- 報告（未検証）: requirements への参照は spec リポジトリ相対、その他の参照は web リポジトリ相対。指定された interaction.integration.test.ts は存在しないため、近傍比較には存在するテストを用いた。

## Follow-up

- なし
