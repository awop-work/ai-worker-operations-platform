# test-audit-control-plane-batch-169 実行Summary

- Task: test-audit-control-plane-batch-169
- Worker: slot-1
- Attempt: d6f0caeb-43eb-4333-810c-6ce5d2c61a27
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:27:56.833Z

## 実行結果

独立した静的監査: tests/unit/invite-lifecycle.test.ts の宣言22件、登録されるruntime test 22件を分類。A 18、U 4、B/C/D/E/F 0。テスト実行・ファイル変更・外部接続なし。指定baseline 926772ffe2e8b13644de942190671860012db6c7 に対し後続変更の証拠は得ていないが、HEADそのものは検証していない。

## 変更Path

- なし

## 検証

- 静的確認: 対象テスト全文、CI workflow、package.json、tsconfig、compiled test runner、対象正式Ticket: 22宣言を確認。実行・型検査・CI履歴照会は依頼のread-only制約により未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-5,33-39 のPR・手動checkは npm run check、package.json:22,45,51-53 でrepository-remainingをbuildしregular runnerを起動する。tsconfig.repository-remaining.json:20,79が対象を含み、scripts/quality/run-compiled-tests.ts:44-60,80-86,98-122がcompiled testを収集・起動する。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外はintegrationのみ。静的にCI対象と判断するが、実際のCI実行成功は未確認。値と実行状態は別軸であり、未実行の証拠があればA等の価値評価とDが重なりうる。
- 報告（未検証）: 各test()はトップレベルに22宣言あり、動的test登録なし、runtime登録22件。test内部のループは別runtime testを生成しない。:433 は6種（正規P2034、plain object、Error偽装、prototype偽装、getPrototypeOf例外Proxy、code getter例外）、:456 は5操作（issue/reissue/revoke/decline/expire）、:503 は5種（prototype偽装、Error偽装、Proxy、getter例外、正規P2034）、:542 は3 issuer（throw、空白を含むtoken、空hash）、:881 は3条件（MEMBER、認可拒否、認可project不一致）。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:433 A — 注入runnerの例外6種を安全なpersistence errorに正規化し、secret非露出とmail未送信を検出。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:456 A — 5つのlifecycle操作のtrusted CONFLICT伝播とmail/audit無しを検出。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:475 A — default transaction adapterのP2034 conflictとcallback audit failureを区別し、snapshot復元・mail無しを確認。ただしclient/rollbackはfake。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:503 A — transaction callback起点の敵対的な例外5種を安全なpersistence errorにしmailを抑止。:433とは注入境界が異なる。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:523 U — 仕事実行後CONFLICTとmail無しを確認するが、snapshot復元自体はテスト注入runnerが明示実行するため、本番rollbackを検出する証拠にはならない。:475も別のfake rollbackであり同一境界の代替と断定しない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:542 A — issuer例外、不正token、空hashで安全なerror、行未作成、mail無し。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:575 A — 異なるHTTPS originのURLをproviderに渡さずFAILEDを記録。src/control-server/invite/invite-mail-boundary.ts:100-115 はorigin境界。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:619 A — 正規化された発行結果、認可operation、期限、mail payload/URL、auditとdelivery結果、project/token非露出をまとめて検出。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:658 A — 確認code正規化、宛先とcodeのみのmail、delivery記録へのcode非混入を検出。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:692 A — Inviteに紐づかない指定宛先を拒否し、送信・delivery記録を抑止。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:713 A — 確認code送信失敗の安全なerror・FAILED記録、retry成功とPENDING/version維持。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:768 A — recorder failure後にerrorを返し、再試行でprovider送信が再度行われる挙動と記録を確認。重複送信の挙動を隠さない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:802 U — recorder未設定を構築時に拒否する構成guard。実行可能だが、これ自体の契約上の必須性や同じ故障を検知する安定した代替は未確認。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:834 A — invitation mail失敗後にInviteがPENDINGで残りFAILED記録、再発行で旧Invite失効・新規PENDING・別のSENT記録となる回復フロー。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:881 A — MEMBER、一般の認可拒否、認可project不一致でDENIEDと副作用無しを確認。タイトルのnon-memberとrevoked-sessionは同じauthorized:falseスタブであり、実際のmembership/session失効を別々に再現していない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:907 A — 未知roleがINPUT_INVALIDとなり、認可・保存・token発行に進まない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:918 A — 再発行で旧PENDING失効/version増加、新Invite・roleとaudit/mailを確認。旧tokenでのaccept拒否は実repositoryではなくmemory repositoryの検証。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:962 A — revoke/decline成功、decline終端replay拒否とaudit重複無し、ACCEPTED readを確認。acceptはmemory repository直接呼出しで、production受諾transactionを証明しない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:1032 A — expiry直前・等値・直後の判定、EXPIRED後のaccept拒否。ただし時刻・状態機械の一部はmemory repository実装であり本番DB境界の証拠ではない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:1091 A — audit失敗時issueを取消し、reissueでは旧PENDING維持・新行無し・追加mail無し。rollbackはsnapshotを使うfake runnerであり実DB atomicityの証明ではない。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:1134 U — untrusted project contextをINPUT_INVALIDとし空repositoryを確認するが、空であることはpersistence read未呼出しを検出できず、タイトルのno persistence callを立証しない。部分的なinput拒否は有効。
- 報告（未検証）: tests/unit/invite-lifecycle.test.ts:1142 U — parser直接呼出しで負version、空token hashのaction/read、不正confirmation codeを個別にINPUT_INVALIDと確認。private preparer単体の維持価値と同じ各入力・結果を検出する安定代替は未確認。
- 報告（未検証）: 設計根拠: implementation-tasks/02-project-access/tickets/AWOP-02-05-D1-invite-lifecycle.md:24-35 は権限、再発行、終端・期限、秘密非露出、audit rollbackを要求。Aはこれらや安全な配送・回復の重要検出に基づく暫定的な維持推奨で、リポジトリ全体に完全な重複が存在しないことの証明ではない。B/Eには同一入力境界・観測結果・faultの具体的代替が必要であり確認できなかった。Fは互換性・動的参照の不存在を証明できず使用しない。

## Follow-up

- なし
