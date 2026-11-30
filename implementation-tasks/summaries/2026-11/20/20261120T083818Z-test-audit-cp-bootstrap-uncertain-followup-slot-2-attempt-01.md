# test-audit-cp-bootstrap-uncertain-followup 実行Summary

- Task: test-audit-cp-bootstrap-uncertain-followup
- Worker: slot-2
- Attempt: 4e2f81b3-1e2c-443e-af1a-44c0b3191c3a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T08:38:18.086Z

## 実行結果

静的調査: 登録12ケースを列挙。分類は各ケースの検出対象に対する暫定評価で、全ケースにCI非選択のDが別途付く。実行・変更・ネットワーク接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象、bootstrap実装、関連テスト、CI workflow、package scripts、3つのtest build tsconfig、requirementsを確認: 実行なし。ケース数・分類・CI選択はソースに基づく静的判断。

## Findings

- 報告（未検証）: 共通 D（価値とは別）: .github/workflows/ci.yml:33-39 → package.json:51-53,45 → scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125。対象は tsconfig.control-plane-tests.json:38-160 の明示対象・awop-* に該当せず、repository-remaining の明示対象（tsconfig.repository-remaining.json:33-105）や maintenance（tsconfig.repository-maintenance.json:28-37）にもない。対象名の参照検索も一致なし。通常のクリーンなビルドではコンパイル・テスト探索されず、PRのregular checkでは実行されないと静的に判断。過去のdist残存物や別経路の実行履歴は未確認。
- 報告（未検証）: 境界と制約: tests/unit/auth-server-bootstrap.test.ts:61-232 のPrismaは配列と疑似トランザクション、:243-259 の鍵resolverは固定バイト、:280-285 のvalidatorは常に成功。GitHub、認証、認可も注入スタブ（:299-333,423-445）。実DBの原子性、並行性、実GitHub認証や実ブラウザ認証の証明ではない。要件上は requirements/02-project-access.md:50-63 がGitHub OAuthと独自Session、requirements/04-workflow.md:174-190 がFinalizer認可・検証・安全停止を要求する。
- 報告（未検証）: 1. :336 production Finalizer overrides — A + C: 1登録内で selected=finalizer、finalizerExecution、finalizerAutomatic、finalizerAutomaticAcceptedVerification、finalizerAutomaticContinuation、undefinedの6反復。Prismaをproduction判定させ、各指定overrideが固定設定エラー、無指定がremote getterの例外に到達すること、読み取り列、DB/external I/Oなしを検査。productionで注入overrideを拒否する安全境界（src/auth/server-bootstrap.ts:1463-1482）はA。一方、正確なgetter列とportを読まない順序はC。tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:802-817 は実構成の存在確認で、override入力の拒否を観測せず代替Bではない。
- 報告（未検証）: 2. :366 nonproduction Finalizer shape — U + C: 1登録、前記5キーを各反復。空Proxyで設定エラー、各キーのpresence再読順と、finalizerExecutionではcreateCommand、それ以外ではexecuteの最初の取得を検査。src/auth/server-bootstrap.ts:1396-1425,1467-1482 の不正注入fail-closedは検出するがnonproduction専用で、独立した利用契約としての必要性は未確定U。厳密な読み順はC。上記integrationの正常production構成は不正port入力を観測しない。
- 報告（未検証）: 3. :381 different Browser auth boundaries — A: RequestとAuditのauthenticate関数のみ異なる注入で固定設定エラーを検査。認証境界の不一致を構成時に拒否する回帰検出。tests/unit/auth-server-runtime-owner.test.ts:236-254 はauthorize不一致をowner.startの失敗と停止で観測し入力とエラー境界が違うため同一Bではない。どちらもスタブで実際の認証成功・拒否を検証しない。
- 報告（未検証）: 4. :401 immutable Route dependencies — U: routeの厳密なキー集合・freeze・origin・secure、内部store/prisma/keyResolver/appBaseUrlの非露出、revoke(null)=falseと鍵未参照を検査。内部露出抑止と境界公開は有意義だが、厳密なキー集合とObject.freezeが必要な公開契約かは未確認。tests/unit/auth-server-runtime-owner.test.ts:433-487 はowner経由のキーと内部非露出を検査するが注入OAuthあり、freeze・null revokeを観測せず同一ではない。
- 報告（未検証）: 5. :423 narrow OAuth bridge — A: githubProviderとidentity upsertを注入し、route/OAuthキー、関数参照、URL/provider認証結果、state発行→同じbindingでconsume成功、identity入力/出力、session発行の時刻と内部ID非露出を検査。重要なOAuth→Session構成接続の成功経路だが、GitHub認証とDBは偽物で単一成功時のみ。tests/integration/github-oauth.test.ts:353-368 はcallback順序を検査するが:69-123でbridge自体を模擬、配線や実store発行を検出しない。tests/unit/application-session.test.ts:395-416,505-550 は下位service境界で、bootstrap公開bridgeの欠落を検出しない。
- 報告（未検証）: 6. :527 OAuth callbacks absent — U: githubProviderなし＋upsertあり、providerあり＋upsertなしの2構成でoauth=null、前者routeキー集合を検査。src/auth/server-bootstrap.ts:2201-2205 の部分構成時の公開停止を検出。tests/unit/awop-02-01-auth-server-production-runtime.test.ts:62-89 は環境credentialの欠落・部分指定を扱い入力境界が異なる。実際に片側のみが支持される構成か、同じ欠落を別テストが検出するかは未確定。
- 報告（未検証）: 7. :556 APP_BASE_URL normalization/Secure — U: http loopback末尾slashとsecure=falseを渡し、originからslash除去とfalse維持を検査。tests/unit/auth-server-runtime-owner.test.ts:351-370 は同じloopback・falseでownerからsecure=falseを観測するが、末尾slash正規化を明示検証しない。Cookie自体の属性は tests/unit/auth-browser-boundary.test.ts:27 以下の別境界。bootstrapの正規化を独立で維持する契約か未確定。
- 報告（未検証）: 8. :568 opaque revoke forwarding — U: 無作為materialに対しfalse、疑似DB検索1回、鍵解決1回、environment=test・purpose=application-session・version=1を検査。正しいHMAC区分と配線の退行は検出するが成功する失効や認証済みsessionの状態変化は未検査。tests/unit/application-session.test.ts:452-477 は下位serviceの実際の失効とpurposeを検査するがprovider入力からの接続ではない。
- 報告（未検証）: 9. :582 invalid Secure — U: boolean以外の文字列を注入し固定文言の設定エラーを検査。実際のCookie secureを操作しない。tests/unit/auth-browser-boundary.test.ts:27 以下はCookie出力境界、production runtimeの環境入力検査も入力層が異なる。型境界を越えた直接注入の必要性は未確定。
- 報告（未検証）: 10. :593 invalid APP_BASE_URL — U: 1登録内で空文字、ftp、HTTPS path付き、userinfo付きの4入力それぞれ固定設定エラー。tests/unit/awop-02-01-auth-server-production-runtime.test.ts:241-263 はproduction設定入口でHTTP非loopbackとuserinfoを拒否するが、直接provider入力と全4形式を同じ観測で検査しない。無関係な値がエラー文言へ露出しない点も検査するが、各形式の製品契約上の必須性は未確定。
- 報告（未検証）: 11. :611 invalid HMAC environment/optional runtime — U: hmacEnvironment='test environment'、idleExpiryMinutes=45、now=1をそれぞれ別構成として固定設定エラー検査。tests/unit/auth-input-validation.test.ts:20-36 は同一environment文字列を下位validatorに入力するがエラー文言も入口も異なりbootstrap変換を保証しない。45分拒否および不正clock注入の必要な公開契約は未確認。
- 報告（未検証）: 12. :641 nonproduction Finalizer error handling — U + C: 無効URLから固定configuration errorを取得し、finalizerVerificationSnapshots getterで同一エラーを投げると参照同一のまま再送出、別のprivate errorならroute.finalizerがundefinedとなることを検査。src/auth/server-bootstrap.ts:1514-1519,1563-1566 の非production分岐の例外封じ込めを検出するが、productionのfail-closedや運用上の復旧は検証せず、error参照同一性はC。非production fallbackの必要性はU。
- 報告（未検証）: B/E/F判定なし: 実際に確認した代替は入力・観測・検出故障が異なるため、単なる近接テストを重複扱いしない。具体的な安価な実境界同等案やobsolete/unreachableで互換性・参照が確認できたケースは特定していない。Uは削除推奨ではない。

## Follow-up

- Uの判定確定には、各注入APIのサポート対象と現在の正式Ticketの契約、および同一入力・観測・故障を検出する代替テストの追加確認が必要。
- 保持するケースをCIで有効にするかは別途判断が必要。現在の通常ビルド対象外という静的所見は実CIログによる確認を行っていない。
