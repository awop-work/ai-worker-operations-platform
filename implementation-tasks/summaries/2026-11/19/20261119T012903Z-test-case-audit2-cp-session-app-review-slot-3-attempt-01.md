# test-case-audit2-cp-session-app-review 実行Summary

- Task: test-case-audit2-cp-session-app-review
- Worker: slot-3
- Attempt: 640a1aff-5092-4ea4-9334-fe4b6b3fbabb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:29:03.908Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を読み取り専用で照合した。40宣言すべてについて判定を記載し、製品経路または代替観測を十分に確認できなかった2件を未判定とした。テストやDB操作は実行していない。ファイル変更なし。

## 変更Path

- なし

## 検証

- CASE|tests/unit/application-session.test.ts|395|残す|Session発行時に平文を保存したり期限を誤設定すると認証情報の漏えいや不適切な有効期間につながる|src/auth/application-session.ts:120、src/auth/application-session-store.ts:361、requirements/02-project-access.md:63: 静的照合
- CASE|tests/unit/application-session.test.ts|416|残す|認証照会だけでidle期限が延長される、または明示操作で絶対期限を超えるとSession寿命が意図せず延びる|src/auth/application-session.ts:163、src/auth/application-session.ts:203: 静的照合
- CASE|tests/unit/application-session.test.ts|435|残す|Sessionローテーション後に旧materialが使える、または絶対期限が更新されると失効を回避できる|src/auth/application-session.ts:245、src/auth/application-session-store.ts:451: 静的照合。メモリ実装による検証であり実DBの原子性を証明するものではない
- CASE|tests/unit/application-session.test.ts|452|残す|期限到達、ログアウト、復元世代変更後も旧Sessionを認証すると失効済み権限が残る|src/auth/application-session.ts:163、src/auth/application-session.ts:309、requirements/10-deployment-and-quality.md:126: 静的照合
- CASE|tests/unit/application-session.test.ts|477|残す|同一materialの用途または環境間でHMACが分離されないと認証情報の境界が崩れる|src/auth/application-session-store.ts:187、src/auth/application-session-store.ts:238: 静的照合
- CASE|tests/unit/application-session.test.ts|505|残す|OAuth Stateの発行時刻や期限境界が誤ると有効なログインが失敗する、または期限切れStateを受け入れる|src/auth/oauth-state-store.ts:148、src/auth/oauth-state-store.ts:276、requirements/02-project-access.md:50: 静的照合
- CASE|tests/unit/application-session.test.ts|550|残す|OAuth Stateのbinding違い、改変、復元世代違いを受け入れると別の認証フローや古いStateが使われる|src/auth/oauth-state-store.ts:204、src/auth/oauth-state-store.ts:276: 静的照合。期限境界は505行とも重なるが、bindingと復元の観測は異なる
- CASE|tests/unit/application-session.test.ts|631|残す|候補取得後に行が消失・変更・消費済みになった場合、再検査せず更新すると古いOAuth Stateを消費し得る|src/auth/oauth-state-store.ts:236、src/auth/oauth-state-store.ts:290: 静的照合。読取順のassertion自体は製品要件ではない
- CASE|tests/unit/application-session.test.ts|668|残す|同じOAuth Stateの同時消費で複数成功すると認証フローを再利用できる|src/auth/oauth-state-store.ts:337、tests/unit/application-session.test.ts:631: 静的照合。制御されたメモリ競合であり実DB競合の証明ではない
- CASE|tests/unit/application-session.test.ts|692|残す|有効なユーザー操作を続けても初回idle期限で失効すると利用中にログアウトされる|src/auth/application-session.ts:203、tests/unit/application-session.test.ts:416: 静的照合。416行は更新値を確認するが初回期限を越えた認証は確認しない
- CASE|tests/unit/application-session.test.ts|705|残す|継続操作で24時間の絶対期限を越えてSessionが存続すると失効が回避される|src/auth/application-session.ts:133、src/auth/application-session.ts:218、tests/unit/application-session.test.ts:416: 静的照合。416行は短時間の更新であり絶対期限到達時の拒否を確認しない
- CASE|tests/unit/application-session.test.ts|720|残す|現在の復元世代が欠落または不正でもSession操作を続けると復元前Sessionの失効境界を保証できない|src/auth/application-session-store.ts:349、requirements/10-deployment-and-quality.md:126: 静的照合
- CASE|tests/unit/application-session.test.ts|733|未判定|createが失効済みレコードを返す場合の発行失敗を検査するが、通常の永続化経路でその状態が発生し得るか確認不足|src/auth/application-session.ts:141、src/auth/application-session-store.ts:361: 実DBのcreate結果および競合時に非ACTIVE行が返る可能性と、同じ失敗を観測する代替テストの照合が必要
- CASE|tests/unit/application-session.test.ts|750|残す|HMAC鍵が取得不能な場合に発行を誤成功させる、またはresolverの呼び出しが壊れると認証基盤が正常に動作しない|src/auth/application-session-store.ts:201、src/auth/application-session-store.ts:238、src/auth/application-session-store.ts:270: 静的照合
- CASE|tests/unit/application-session.test.ts|765|残す|鍵更新後に現行鍵が取得不能でも旧鍵が利用可能な場合、旧digestを探さないと有効なSessionとOAuth Stateを使えない|src/auth/application-session.ts:341、src/auth/oauth-state-store.ts:204: 静的照合
- CASE|tests/unit/application-session.test.ts|800|残す|不正な鍵設定を単なる鍵不足として旧鍵へフォールバックすると設定障害を隠して認証を続行する|src/auth/application-session-store.ts:238、src/auth/application-session.ts:341、src/auth/oauth-state-store.ts:204: 静的照合。765行は取得不能な鍵での継続を検証し、不正設定の拒否とは異なる
- CASE|tests/unit/application-session.test.ts|827|残す|digest候補のDB照会が失敗したとき旧鍵へ進むと永続化障害を認証不一致として扱い得る|src/auth/application-session.ts:341、src/auth/oauth-state-store.ts:236: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|433|残す|注入transaction runnerが例外を返した際に生の例外を露出、または競合と誤分類すると秘密情報漏えいや誤った再試行判断につながる|src/control-server/invite/invite-lifecycle.ts:349、tests/unit/invite-lifecycle.test.ts:475: 静的照合。475行は既定adapter内の失敗を対象とする
- CASE|tests/unit/invite-lifecycle.test.ts|456|残す|各招待操作のtransactionが競合したとき成功扱いやメール送信をすると未確定状態が外部に伝わる|src/control-server/invite/invite-lifecycle.ts:384、src/control-server/invite/invite-lifecycle.ts:434、src/control-server/invite/invite-lifecycle.ts:549: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|475|残す|既定transaction adapterがDB競合とcallback失敗を混同すると失敗の扱いや秘密情報の保護が崩れる|src/control-server/invite/invite-lifecycle.ts:349、tests/unit/invite-lifecycle.test.ts:503: 静的照合。503行はcallback由来の敵対的例外を扱う
- CASE|tests/unit/invite-lifecycle.test.ts|503|残す|transaction callback由来の例外がDB競合に偽装される、または詳細が外に出ると誤分類や情報漏えいが起こる|src/control-server/invite/invite-lifecycle.ts:359、tests/unit/invite-lifecycle.test.ts:433: 静的照合。433行は注入runnerからの例外であり境界が異なる
- CASE|tests/unit/invite-lifecycle.test.ts|523|残す|transaction作業後に競合が返る場合、招待作成の成功メールを送ると存在しない招待を配布する|src/control-server/invite/invite-lifecycle.ts:395、src/control-server/invite/invite-lifecycle.ts:428: 静的照合。ロールバックはテストrunner自身が模擬しており実DBのロールバック証明ではない
- CASE|tests/unit/invite-lifecycle.test.ts|542|残す|token issuerの異常や不正なmaterialをそのまま処理すると秘密値の漏えいまたは使えない招待の発行につながる|src/control-server/invite/invite-lifecycle.ts:313、src/control-server/invite/invite-lifecycle-input.ts:345: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|575|残す|招待URLが固定HTTPS origin以外を指して配送されると招待tokenを攻撃者の宛先に誘導し得る|src/control-server/invite/invite-mail-boundary.ts:186、requirements/10-deployment-and-quality.md:65: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|619|残す|招待発行時に認可、期限、応答・Audit・メールの情報制限が壊れると権限外発行やProject情報・token漏えいが起こる|src/control-server/invite/invite-lifecycle.ts:384、src/auth/invite-production-composition.ts:34、requirements/02-project-access.md:53、requirements/02-project-access.md:60: 静的照合。tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:58は近い実DB経路だが同じAudit観測を確認していない
- CASE|tests/unit/invite-lifecycle.test.ts|658|残す|確認コード配送にProject情報や招待tokenが混入するとメール事業者へ不要な情報が送られる|src/control-server/invite/invite-lifecycle.ts:529、src/control-server/invite/invite-mail-boundary.ts:224、requirements/09-interface-and-artifacts.md:166: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|692|残す|招待に紐付かない宛先への確認コード配送を許すと第三者にコードが届く|src/control-server/invite/invite-lifecycle.ts:529、requirements/02-project-access.md:56: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|713|残す|確認コード配送失敗を記録せず、または再送でInvite状態を変えると障害を追跡できず招待処理が壊れる|src/control-server/invite/invite-lifecycle.ts:529、src/control-server/invite/invite-mail-boundary.ts:224: 静的照合。tests/integration/awop-invite-production-composition.test.ts:172は近いが同一の配送記録とInvite versionの観測は未照合
- CASE|tests/unit/invite-lifecycle.test.ts|768|残す|配送後の記録失敗を成功として返すと監査欠落を隠し、再試行時の再配送も誤認する|src/control-server/invite/invite-mail-boundary.ts:164、src/control-server/invite/invite-mail-boundary.ts:224: 静的照合。713行はprovider側の失敗を扱う
- CASE|tests/unit/invite-lifecycle.test.ts|802|残す|配送recorderなしで構成可能になると配送結果を記録できない構成が起動する|src/control-server/invite/invite-mail-boundary.ts:120、src/auth/invite-production-composition.ts:41: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|834|残す|Invite commit後のメール失敗や再発行の記録が壊れると利用者は招待の状態と配送結果を判断できない|src/control-server/invite/invite-lifecycle.ts:428、src/control-server/invite/invite-lifecycle.ts:434、src/auth/invite-production-composition.ts:41: 静的照合。確認コード配送を扱う713行とは発行・再発行の状態遷移が異なる
- CASE|tests/unit/invite-lifecycle.test.ts|881|残す|非Admin、非member、別Projectの認可拒否後に招待やメールを作ると権限外発行が起こる|src/control-server/invite/invite-lifecycle.ts:384、requirements/02-project-access.md:53、requirements/02-project-access.md:115: 静的照合。宣言名にrevoked-sessionとあるが、本文は認可portの拒否を模擬しており実Session失効そのものを証明しない
- CASE|tests/unit/invite-lifecycle.test.ts|907|残す|未知Roleの招待が認可や永続化へ進むと不正な権限の招待を作り得る|src/control-server/invite/invite-lifecycle-input.ts:345、src/control-server/invite/invite-lifecycle.ts:384: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|918|残す|同一Projectと正規化済みメールへの再発行後に旧招待が有効なままだと旧tokenで参加できる|src/control-server/invite/invite-lifecycle.ts:434、src/control-server/persistence/invite-repository.ts:674、requirements/02-project-access.md:59: 静的照合。実受諾の経路はsrc/control-server/invite/invite-acceptance.ts:259
- CASE|tests/unit/invite-lifecycle.test.ts|962|残す|取消・拒否の状態遷移や再実行拒否が壊れると終了済み招待が再使用される、またはAuditが重複する|src/control-server/invite/invite-lifecycle.ts:549、src/control-server/persistence/invite-repository.ts:553、requirements/02-project-access.md:55: 静的照合。tests/unit/invite-repository.test.ts:348は受諾の終端状態を対象とし、lifecycleの拒否Auditを同じ形では確認しない
- CASE|tests/unit/invite-lifecycle.test.ts|1032|残す|招待期限直前・到達時・直後の失効判定が誤ると有効な招待を早期失効させる、または期限切れ招待を使用できる|src/control-server/persistence/invite-repository.ts:553、requirements/02-project-access.md:54、tests/unit/invite-repository.test.ts:431: 静的照合。代替の431行は受諾時の境界でありlifecycleのexpire結果と同じ観測ではない
- CASE|tests/unit/invite-lifecycle.test.ts|1091|残す|発行・再発行のAudit追加失敗後に招待変更やメールだけが残ると監査のない状態変更が生じる|src/control-server/invite/invite-lifecycle.ts:395、src/control-server/invite/invite-lifecycle.ts:445、requirements/09-interface-and-artifacts.md:241: 静的照合。メモリtransactionの検証であり実DBのロールバック証明ではない
- CASE|tests/unit/invite-lifecycle.test.ts|1134|残す|信頼できないProject contextを失効操作に渡したとき永続化へ進むとProject境界を越えた状態変更につながり得る|src/control-server/invite/invite-lifecycle-input.ts:419、src/control-server/persistence/invite-repository.ts:686: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|1142|残す|不正なversion、token hash、確認コードが入力準備を通過すると後続操作が不正入力を扱う|src/control-server/invite/invite-lifecycle-input.ts:365、src/control-server/invite/invite-lifecycle-input.ts:379、src/control-server/invite/invite-lifecycle-input.ts:405、src/control-server/invite/invite-lifecycle-input.ts:439: 静的照合
- CASE|tests/unit/invite-lifecycle.test.ts|1156|未判定|property getterが例外を投げた場合の安全な処理エラーを検査するが、通常のHTTP入力からProxyや投げるgetterが到達する製品経路を確認できていない|src/control-server/invite/invite-lifecycle-input.ts:439、src/control-server/invite/invite-lifecycle-input.ts:456: 内部呼び出し元で例外を投げるオブジェクトが渡り得るか、また同じ安全なエラーを観測する代替テストの確認が必要

## Findings

- 報告（未検証）: 実Sessionの発行・照会・操作・失効はsrc/auth/application-session.ts:120、:163、:203、:309を確認した。Invite発行と受諾はsrc/control-server/invite/invite-lifecycle.ts:384、src/control-server/invite/invite-acceptance.ts:259、およびsrc/auth/invite-production-composition.ts:34を確認した。
- 報告（未検証）: 残す判定は各ケースの観測を保持する必要性を示す。実DBを使わないテストで、DB上の競合やロールバックの正しさまで証明したものではない。
- 報告（未検証）: 指定範囲の調査では削除時に同じ観測を維持できる代替を十分に確認できたケースはなかった。

## Follow-up

- 未判定の733行について、永続化createの実際の返却状態と競合条件を確認する。
- 未判定の1156行について、HTTP以外を含む呼び出し元から例外を投げるpropertyが到達する可能性を確認する。
