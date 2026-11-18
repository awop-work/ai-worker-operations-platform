# cancel-audit-outcome-design-review-20261109 実行Summary

- Task: cancel-audit-outcome-design-review-20261109
- Worker: slot-1
- Attempt: dd49ada9-dba2-4f46-8ddf-ceb77f9b6769
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T03:38:33.952Z

## 実行結果

最小案は Cancel audit 境界で安全な固定文言の組み込み Error を直接送出し、load 診断ではそのエラーを OTHER と扱うことです。監査失敗時のロールバックと入力の受理・拒否順を維持できますが、既存の Cancel audit 固有 code／field 診断は失われます。その診断まで維持するには、信頼できる明示的な結果を診断側へ渡す API の変更が必要です。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、Ticket、要件を読み取り調査: 完了。テスト、DB、ネットワークにはアクセスしていません。

## Findings

- 報告（未検証）: 観察: 要件 requirements/07-conflict-and-gates.md の 12.5 は Cancel の操作者・日時・理由の監査保存を要求します。Ticket implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-11-C2-cancel-auth-offline-races.md:13 は安全な scalar metadata と同一 Transaction の append を指定しています。
- 報告（未検証）: 観察: src/control-server/task-assignment/cancel-state-machine.ts:871 では cancelReason、reason の順に存在する値を両方検証し、異なる場合は拒否します。どちらもなければ CANCEL_REQUESTED です。理由検証は同ファイル:903 で認可・DB mutation より前に実行され、失敗は Cancel state machine の入力エラーに変換されます。両方指定時、後者の検証失敗でも field は cancelReason です。この順序と変換を維持する必要があります。
- 報告（未検証）: 観察: src/control-server/task-assignment/cancel-audit-boundary.ts:113 は理由を長さ・文字種・秘密情報パターンで制限し、:295 以降で shape、必須項目、Project、Task、Execution、actor、reason、日時、generation、event ID、digest、追加 metadata の順に検証します。:402 で CANCEL／ACCEPTED と安全な metadata に写像し、:443 では appendPort を先に検証してから入力を準備します。reason は digest の構成要素でもあります。
- 報告（未検証）: 観察: src/control-server/task-assignment/cancel-state-machine.ts:1151 は caller-owned transaction で実行され、監査 port がない場合は mutation 前に拒否します。:1603-1679 では Lease／Queue 更新と履歴作成などの後、同じ transaction を渡して audit append を await します。src/control-server/task-assignment/task-state-repository.ts:1585-1659 の通常構成は Serializable Prisma transaction を所有し、失敗後に retry または persistence エラーへの変換を行います。監査失敗を transaction callback 内で正常な戻り値にすると、既存の部分更新が commit される具体的な危険があります。
- 報告（未検証）: 観察: src/control-server/task-assignment/cancel-terminal-transaction-input.ts:451-459 は同じ理由 parser を使い、省略・null は REMOTE_CONFIRMED、不正値は terminal 入力エラーに変換します。この検証は ready 判定による早期 return より前です。terminal の監査は cancel-terminal-transaction-effects.ts:184-225 で別途構築・append されます。
- 報告（未検証）: 観察: 指定 read scope 内で Cancel audit の code、field、信頼済み identity を実際に分類する利用先は tests/load/database-fair-dispatch-cancel-diagnostics.ts:38-60 です。同ファイル:126-153 は transaction の元の例外を捕捉し、repository 側で包まれたエラーより優先します。tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:33-58 は固有分類と偽造拒否を確認します。tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:429-453 も unsafe code と identity を直接検査します。理由 parser の二つの production 呼び出し元は例外全体をそれぞれの入力エラーに変換し、code や identity を参照しません。指定範囲外の利用先は確認していません。
- 報告（未検証）: 提案: cancel-audit-boundary.ts の family／registry を除き、各検証失敗は既存と同じ固定文言と安全な固定 field 名だけを使った組み込み Error で送出します。ownValue の descriptor 取得だけを try/catch に入れ、descriptor 不正の判定は catch の外に置けば、通常の失敗を再識別する必要はありません。既存の検証条件、順序、append の await、state machine と terminal の catch 位置は維持します。unit test は安全な拒否と値非露出を検証し、load 診断とそのテストは該当例外を OTHER として扱います。
- 報告（未検証）: 制約: 上記の direct Error 案では load 診断の CANCEL_AUDIT_BOUNDARY／code／field、および直接呼び出し元が観測できる Error の name・code・field・identity は維持できません。また現行 ownValue は、descriptor trap が既に登録された本物の Cancel audit error を投げた場合にそれを再送出するため、catch を狭める案はその特殊ケースのエラー分類を変えます。正確な例外 API の互換性まで必要なら、単純な置換を完全な振る舞い維持とは呼べません。
- 報告（未検証）: 代替提案: 固有診断を保持する場合は、境界の検証を固定された code／field の discriminated result にし、その結果を信頼された transaction 実行経路から load 診断へ明示的に渡します。失敗結果を受け取った transaction callback は必ず固定文言の Error を投げ、診断情報は失敗した attempt ごとの閉じたコンテキストで記録します。未知の例外や appendPort／factory が投げた例外は結果に変換せず、既存の伝播・retry を保ちます。これには cancel-audit-boundary.ts、cancel-state-machine.ts、task-state-repository.ts の診断情報の受け渡し API、および load measurement／diagnostics と該当テストの変更が必要です。terminal 側は理由結果の確認方法を合わせ、現在の入力エラーへ変換します。診断のために Error の message、name、code、field を照合してはいけません。攻撃者がそれらを模造でき、例えば private input を field に入れた例外を投げられるためです。診断結果も固定の code と field の許可リストのみを扱います。
- 報告（未検証）: 検証対象: tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:388 の安全な metadata 写像とパス・秘密値の拒否、tests/load/database-fair-dispatch-cancel-diagnostics.test.ts の安全な分類・偽造拒否、理由の既定値・両指定の順序・terminal の ready 前の拒否を確認します。例外を投げる Proxy、未検証 field、factory／appendPort の偽造 Error、異なる理由を同時に指定した入力、診断の並行 attempt も対象です。
- 報告（未検証）: 実 DB の最終確認: tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:293 の同一 Project／Version の並行 Cancel が一度だけ成功し audit が一件であること、:374 の append 失敗で Task、Claim、Lease、Execution、履歴、audit が戻ることを専用 awop_test で skip なしに確認します。新設計の準備失敗が mutation 後に起きる場合も同じ rollback を確認し、必要に応じ Queue／Command の部分更新も照合します。terminal と認可経路の既存 integration tests も影響に応じ確認します。これらは今回実行していません。

## Follow-up

- なし
