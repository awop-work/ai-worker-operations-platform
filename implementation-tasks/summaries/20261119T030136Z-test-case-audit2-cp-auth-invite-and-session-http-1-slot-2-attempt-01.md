# test-case-audit2-cp-auth-invite-and-session-http-1 実行Summary

- Task: test-case-audit2-cp-auth-invite-and-session-http-1
- Worker: slot-2
- Attempt: 6bcd4458-9fb3-4b7f-a81f-4ee54e16cfc8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:01:36.623Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を読み取り専用で確認し、指定された37宣言をそれぞれ判定した。29件を残す、1件を削除可、7件を未判定とした。未判定は公開経路や代替試験の証拠が不足する。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/application-session.test.ts|137|残す|発行済みSessionの保存・rotation・失効が壊れると旧Cookieで認証が続く、または新Cookieを使えない。DB保存値が平文でないことも確認する|tests/integration/application-session.test.ts:137、src/auth/application-session.ts:111、src/auth/application-session.ts:309: 静的照合
- CASE|tests/integration/application-session.test.ts|169|残す|idle期限ちょうどの認証で失効処理が壊れると期限切れSessionが使われる|tests/integration/application-session.test.ts:169、src/auth/application-session.ts:170、src/auth/application-session.ts:189: 静的照合
- CASE|tests/integration/application-session.test.ts|197|残す|OAuth Stateの期限または一回限りの消費が壊れると古いStateや再送が受理される|tests/integration/application-session.test.ts:197、src/auth/oauth-state-store.ts:204、src/auth/oauth-state-store.ts:313、src/auth/oauth-state-store.ts:337: 静的照合
- CASE|tests/integration/application-session.test.ts|254|残す|provider・callback・transactionの不一致時にStateが受理または保留のまま残ると別の認証取引に使われ得る|tests/integration/application-session.test.ts:254、src/auth/oauth-state-store.ts:300、src/auth/oauth-state-store.ts:318: 静的照合
- CASE|tests/integration/application-session.test.ts|306|残す|同時consumeで両方成功するとOAuth Stateの一回限りの保証が崩れる。逐次再送の197行ではDB競合を代替しない|tests/integration/application-session.test.ts:306、tests/integration/application-session.test.ts:197、src/auth/oauth-state-store.ts:337: 静的照合
- CASE|tests/integration/auth-security.test.ts|148|残す|CSRF Cookie・Header・Originが不正なlogoutでrevokeやCookie消去が起きると第三者がセッションを妨害できる|tests/integration/auth-security.test.ts:148、src/app/api/auth/logout/route.ts:30、src/auth/csrf.ts:144: 静的照合
- CASE|tests/integration/auth-security.test.ts|174|残す|正常logoutでrevoke後にCookieが残る、またはレスポンスが壊れると利用者のlogoutが完了しない|tests/integration/auth-security.test.ts:174、src/app/api/auth/logout/route.ts:20、src/app/api/auth/logout/route.ts:59: 静的照合
- CASE|tests/integration/auth-security.test.ts|186|残す|Session欠落時のlogoutで正常時と異なる応答やCookie残存が生じるとlogoutの収束性が崩れる|tests/integration/auth-security.test.ts:186、src/app/api/auth/logout/route.ts:27、src/app/api/auth/logout/route.ts:59: 静的照合。この宣言の入力は欠落Sessionであり、不正なSession値そのものは確認していない。
- CASE|tests/integration/auth-security.test.ts|198|残す|revoke失敗時にCookieを消すとサーバー側Sessionが有効なまま利用者が失敗を認識しにくくなる|tests/integration/auth-security.test.ts:198、src/app/api/auth/logout/route.ts:20、src/app/api/auth/logout/route.ts:59: 静的照合
- CASE|tests/integration/auth-security.test.ts|209|残す|runtime取得不能時のlogoutで成功を返す、またはCookieを消すと失効未完了を隠す|tests/integration/auth-security.test.ts:209、src/app/api/auth/logout/route.ts:20、src/app/api/auth/logout/route.ts:30: 静的照合
- CASE|tests/integration/auth-security.test.ts|220|削除可|Session CookieとCSRF Cookieを併送する正常logoutでSessionが文字列としてrevokeへ渡る観測は174行も行い、Cookie解析は単体試験でも確認する。両試験とも渡された値の一致までは保証しない|tests/integration/auth-security.test.ts:174、tests/integration/auth-security.test.ts:220、tests/unit/auth-browser-boundary.test.ts:27、src/app/api/auth/logout/route.ts:59: 近接ケースを比較
- CASE|tests/integration/invite-confirmation-code-route.test.ts|333|残す|通常登録後の確認コードHTTP入口が依存関係へ接続されないと送信要求が失敗する。依存操作は注入されたモックであり実DBや実配送の証明ではない|tests/integration/invite-confirmation-code-route.test.ts:333、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:293: 静的照合
- CASE|tests/integration/invite-confirmation-code-route.test.ts|470|残す|再発行後も旧コードが受理される、保存先recipientが使われない、または新コードが再利用可能になると招待先確認が破綻する。手組みの操作ブリッジを用いるため本番compositionの証明ではない|tests/integration/invite-confirmation-code-route.test.ts:470、tests/integration/invite-confirmation-code-route.test.ts:581、requirements/02-project-access.md:56、requirements/02-project-access.md:57: 静的照合
- CASE|tests/invites/confirmation-code-route.test.ts|113|残す|確認コード発行の公開応答にrecipientやコードが混入すると未参加者への情報漏えいになる|tests/invites/confirmation-code-route.test.ts:113、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:263、requirements/02-project-access.md:60: 静的照合。発行操作はモックであり配送内容は検証しない。
- CASE|tests/invites/confirmation-code-route.test.ts|130|残す|明示的な再発行要求が初回発行へ振り分けられると旧コード失効の意図が実現されない|tests/invites/confirmation-code-route.test.ts:130、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:91、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:242、requirements/02-project-access.md:57: 静的照合。DBでの実際の旧コード失効は統合試験470行が別途確認する。
- CASE|tests/invites/confirmation-code-route.test.ts|155|未判定|公開入力resendをreissueへ変換する互換動作を検査するが、利用者側の使用状況と互換維持要件を確認できず、削除時の影響を確定できない|tests/invites/confirmation-code-route.test.ts:155、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:98: 互換性の根拠が不足
- CASE|tests/invites/confirmation-code-route.test.ts|173|残す|未認証またはCSRF不正の確認コード要求が通ると他人のブラウザを利用した発行操作が可能になる|tests/invites/confirmation-code-route.test.ts:173、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:207、requirements/02-project-access.md:56: 静的照合
- CASE|tests/invites/confirmation-code-route.test.ts|195|残す|recipient指定を含む不正本文、期限切れまたは失効済み招待を受理すると配送先の操作や無効な招待の使用につながる|tests/invites/confirmation-code-route.test.ts:195、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:91、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:143、requirements/02-project-access.md:57: 静的照合
- CASE|tests/invites/confirmation-code-route.test.ts|230|残す|Tokenから解決した対象不在・不一致や発行拒否を成功として扱うと異なる招待への操作または失敗の隠蔽につながる|tests/invites/confirmation-code-route.test.ts:230、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:232、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:242: 静的照合
- CASE|tests/invites/confirmation-code-route.test.ts|264|残す|確認コード受諾の結果を誤変換すると利用者に誤った状態を示し、例外詳細を返すと内部情報が漏れる|tests/invites/confirmation-code-route.test.ts:264、src/app/api/invites/[token]/accept/route-implementation.ts:103、src/app/api/invites/[token]/accept/route-implementation.ts:128: 静的照合。この試験は結果のHTTP投影を検査し、コードの実際の認可・消費はモックしている。
- CASE|tests/unit/application-session-runtime.test.ts|139|未判定|注入Prisma・時刻・鍵とSessionおよびOAuth Stateの接続を確認するが、実際の本番compositionと同じ故障を検出する代替試験を照合できていない|tests/unit/application-session-runtime.test.ts:139、src/auth/application-session-runtime.ts:24: 代替となる本番composition試験の照合が不足
- CASE|tests/unit/auth-browser-boundary.test.ts|27|残す|公開Session Cookieの属性または期限が壊れるとブラウザでの秘密保持や有効期間が変わる|tests/unit/auth-browser-boundary.test.ts:27、src/auth/session-cookie.ts:74、src/app/api/auth/github/callback/route.ts:109: 静的照合
- CASE|tests/unit/auth-browser-boundary.test.ts|72|残す|CSRF CookieとHeader・Originの照合が壊れると変更操作を第三者が誘発できる。logout試験148行は発行属性や欠落Originをすべて代替しない|tests/unit/auth-browser-boundary.test.ts:72、tests/integration/auth-security.test.ts:148、src/auth/csrf.ts:103、src/auth/csrf.ts:144: 近接ケースを比較
- CASE|tests/unit/auth-browser-boundary.test.ts|147|残す|表示名欠落や空白時のfallbackが壊れると認証済み本人情報を正しく表示できない|tests/unit/auth-browser-boundary.test.ts:147、src/auth/display-name.ts:31、src/app/api/auth/me/route-implementation.ts:113: 静的照合
- CASE|tests/unit/auth-browser-boundary.test.ts|175|未判定|不正なCookie生成入力で秘密値を含まない例外を確認するが、その例外が公開応答やログに到達する実経路と代替の漏えい試験を確認できていない|tests/unit/auth-browser-boundary.test.ts:175、src/auth/session-cookie.ts:74、src/auth/csrf.ts:103: 公開観測への到達性の確認が不足
- CASE|tests/unit/task-contract-repository-boundaries.test.ts|54|残す|偽造Project contextや不正IDで読み取りが進む、またはstorage例外が露出すると境界逸脱や内部情報漏えいにつながる|tests/unit/task-contract-repository-boundaries.test.ts:54、src/control-server/persistence/task-contract-repository-input.ts:229、src/control-server/persistence/task-contract-repository.ts:115: 静的照合
- CASE|tests/unit/task-contract-repository-boundaries.test.ts|71|残す|取得行のProjectが要求と異なる場合に拒否しなければ他ProjectのContractが返され得る|tests/unit/task-contract-repository-boundaries.test.ts:71、src/control-server/persistence/task-contract-repository-mapping.ts:208、src/control-server/persistence/task-contract-repository-mapping.ts:213: 静的照合。異常な保存行をモックして防御境界を検査する。
- CASE|tests/unit/task-contract-repository-boundaries.test.ts|80|残す|Requester・Repository・Evidenceが対象Projectに属さないまま書き込まれると別Projectの参照をContractに混入できる|tests/unit/task-contract-repository-boundaries.test.ts:80、src/control-server/persistence/task-contract-repository.ts:153、src/control-server/persistence/task-contract-repository.ts:183、src/control-server/persistence/task-contract-repository.ts:210: 静的照合
- CASE|tests/unit/task-contract-repository-boundaries.test.ts|106|未判定|途中書き込み後の不変条件違反を検査するが、rollbackはテスト自身の偽transactionが模擬しており、実DBの原子性を証明しない。削除判断には同じ失敗点で実DBの残存行を確認する代替試験が必要|tests/unit/task-contract-repository-boundaries.test.ts:41、tests/unit/task-contract-repository-boundaries.test.ts:106、src/control-server/persistence/task-contract-repository.ts:115: 実DB代替の照合が不足
- CASE|tests/unit/task-contract-schema.test.ts|55|未判定|正常Contractの値と深いfreezeを検査するが、公開入力からの利用経路でfreezeの破綻がどう観測されるか、同条件を検出する代替が未確認|tests/unit/task-contract-schema.test.ts:55、src/control-server/persistence/task-contract-repository-input.ts:237: 変更可能性の影響と代替試験の照合が不足
- CASE|tests/unit/task-contract-schema.test.ts|70|残す|必須項目欠落のContractが受理されると承認対象の内容が欠けたまま保存・利用され得る|tests/unit/task-contract-schema.test.ts:70、src/control-server/persistence/task-contract-repository-input.ts:237、requirements/03-request-contract.md:142: 静的照合
- CASE|tests/unit/task-contract-schema.test.ts|82|残す|必須値の空を受理すると実行対象や受入条件が欠け、逆に明示的な空のrisk・gateを拒否すると有効なContractを保存できない|tests/unit/task-contract-schema.test.ts:82、src/control-server/persistence/task-contract-repository-input.ts:237、requirements/03-request-contract.md:142: 静的照合
- CASE|tests/unit/task-contract-schema.test.ts|111|残す|許可範囲と禁止範囲の一致・親子重複を許すと承認済み作業範囲を一意に解釈できない|tests/unit/task-contract-schema.test.ts:111、src/control-server/persistence/task-contract-repository-input.ts:237、requirements/03-request-contract.md:159: 静的照合
- CASE|tests/unit/task-contract-schema.test.ts|146|残す|scopeが未宣言Repositoryを参照する、または別Repositoryの同一パスを誤って競合と判定すると作業範囲の境界が壊れる|tests/unit/task-contract-schema.test.ts:146、src/control-server/persistence/task-contract-repository-input.ts:237、requirements/03-request-contract.md:159: 静的照合
- CASE|tests/unit/task-contract-schema.test.ts|210|残す|広すぎるパスや無関係な項目を許可範囲として受理すると承認した範囲を超える作業につながり得る|tests/unit/task-contract-schema.test.ts:210、src/control-server/persistence/task-contract-repository-input.ts:237、requirements/03-request-contract.md:199: 静的照合
- CASE|tests/unit/task-contract-schema.test.ts|235|残す|型違い・未知フィールド・重複値を含むContractが受理されると保存後の解釈や検証条件が変わり得る|tests/unit/task-contract-schema.test.ts:235、src/control-server/persistence/task-contract-repository-input.ts:237、src/control-server/persistence/task-contract-repository-mapping.ts:252: 静的照合
- CASE|tests/unit/task-contract-schema.test.ts|279|未判定|Proxyの検査例外を安全なエラーへ正規化する試験だが、JSON等の公開入力からそのProxyが到達する経路を確認できない。内部呼び出し元での必要性または具体的な代替試験の確認が必要|tests/unit/task-contract-schema.test.ts:279、src/control-server/persistence/task-contract-repository-input.ts:237: 故障の到達性と代替試験の照合が不足

## Findings

- 報告（未検証）: Session Cookie解析を扱う tests/integration/auth-security.test.ts:220 は、同じ正常logoutでrevoke引数が文字列になる観測を174行が持ち、Cookie解析自体は tests/unit/auth-browser-boundary.test.ts:27 が扱うため削除可能と判断した。どちらもrevoke引数が送信されたCookie値と完全一致することは保証しない。
- 報告（未検証）: 招待確認コードのDB統合試験470行は保存recipient、世代失効、旧コード拒否、新コード受諾と再利用拒否を確認するが、操作ブリッジをテスト内で組み立てる。本番composition全体を実DBで証明する試験として扱わない。
- 報告（未検証）: Contract repositoryの106行は偽transactionによるrollbackの模擬であり、実PostgreSQLでのrollbackの証拠ではない。
- 報告（未検証）: Task Contract schemaは固定Protocol packageから提供され、許可された読取範囲にはProtocol実装が含まれない。Control Plane側の利用箇所と指定試験を根拠に判定し、到達性や代替が不明なものは未判定とした。

## Follow-up

- 未判定7件について、公開互換性、実際の到達経路、同じ故障を検出する代替試験を確認する。
- Contract repositoryの106行を削除候補とする場合は、途中書き込み後の不変条件違反で実DBに部分行が残らないことを確認する代替試験を照合する。
