# test-case-audit2-cp-repository-setup-availability-and-auth 実行Summary

- Task: test-case-audit2-cp-repository-setup-availability-and-auth
- Worker: slot-3
- Attempt: b1fb5a4a-38ea-4acd-8045-f5908ab53a38
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:56:29.561Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定41宣言を読み取り専用で判定した。1宣言は既存ケースと重複するため削除可能、1宣言は安全上必要な観測を統合後に削除可能と判断した。残りは維持を推奨する。テストやDBは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- 静的調査: 指定テスト、近接テスト、製品経路、requirementsを照合。隔離環境の準備、テスト実行、外部接続、DB操作は行っていない。
- CASE|tests/unit/runner-repository-setup.test.ts|16|残す|不正なselectorやOwner・local path注入を受付けると認可境界または非送信条件が崩れる。HTTP経由の近接ケースは全actionを検査しない|src/control-server/runner-transport/runner-repository-setup.ts:16、tests/unit/runner-repository-setup.test.ts:39、spec/requirements/05-local-runner.md:50: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|28|残す|Bearer不備や不正JSONで処理に到達する、または応答がキャッシュされる故障をHTTP境界で検出する|src/app/api/runner/v1/repository-bindings/route-implementation.ts:17、tests/unit/runner-repository-setup.test.ts:39: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|51|残す|公開HTTPSの背後で内部HTTP転送する構成を誤って拒否するとRunnerのsetupが利用不能になる|src/app/api/runner/v1/repository-bindings/route-implementation.ts:19、tests/integration/runner-repository-setup.test.ts:74: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|77|残す|公開Origin設定が不正でも転送ヘッダーを信頼して処理すると安全な構成判定が失われる|src/app/api/runner/v1/repository-bindings/route-implementation.ts:4、tests/unit/runner-repository-setup.test.ts:78: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|92|残す|業務上の拒否と例外を混同すると状態コードが誤り、例外詳細やCredentialが漏れる可能性がある。別moduleの同種テストより結果種別と例外を広く観測する|src/app/api/runner/v1/repository-bindings/route-implementation.ts:27、tests/unit/runner-availability-module-boundary.test.ts:175: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|119|残す|認証・Membership拒否や依存障害で書込みがcommitされると拒否済み操作の副作用が残る|src/control-server/runner-transport/runner-repository-setup.ts:73、tests/integration/runner-repository-setup.test.ts:105: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|155|残す|別々にロードされた実認証とsetup間で否認結果を受け渡せないと無効Credentialが誤分類される|src/control-server/runner-transport/runner-authentication.ts:1084、src/control-server/runner-transport/runner-repository-setup.ts:75、src/app/api/runner/v1/repository-bindings/route.ts:7: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|169|残す|savepointやcommitの障害を通常の認証拒否と誤認すると障害が隠れ、取引結果を誤って扱う|src/control-server/runner-transport/runner-repository-setup.ts:143、tests/unit/runner-repository-setup.test.ts:172: 判定済み
- CASE|tests/unit/runner-repository-setup.test.ts|184|残す|Project binding作成後の一意性競合を通常結果に変換する際、rollbackしないと片側だけの権限が残る。DB障害の例外rollbackを検査する近接integrationとは異なる|src/control-server/runner-transport/runner-repository-setup.ts:126、tests/integration/runner-repository-setup.test.ts:129: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|83|残す|初回Catalog・認可・再送で実DB上のbindingが収束しない、またはsetupだけでRunnerがAVAILABLEになる故障を検出する|src/auth/server-bootstrap.ts:2165、spec/requirements/05-local-runner.md:56、tests/integration/runner-repository-setup.test.ts:91: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|105|残す|失効Credential、別Runner、権限喪失や無効Repositoryからbindingが作られると権限を越える|src/control-server/runner-transport/runner-repository-setup.ts:75、spec/requirements/02-project-access.md:115、tests/integration/runner-repository-setup.test.ts:125: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|129|残す|binding書込み失敗時の実DB rollbackと並行認可後の一意な収束を検査する。mockの競合検査だけでは実Transactionを確認できない|tests/integration/runner-repository-setup.test.ts:131、tests/unit/runner-repository-setup.test.ts:184、src/control-server/runner-transport/runner-repository-setup.ts:147: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|143|残す|Runner削除と認可が競合すると失効後に利用可能なbindingが残る可能性がある|src/control-server/runner-transport/runner-registration-removal.ts:23、spec/requirements/05-local-runner.md:48、tests/integration/runner-repository-setup.test.ts:145: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|153|残す|Membership離脱と初回認可の競合で旧Ownerの権限が残る故障を実DBで検査する|src/control-server/runner-transport/runner-repository-setup.ts:108、spec/requirements/02-project-access.md:119、tests/integration/runner-repository-setup.test.ts:159: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|175|残す|現在権限を持つOwnerの明示的な再認可で失効済みedgeを同一ID・更新Versionで復帰できないと再設定が壊れる|tests/integration/runner-repository-setup.test.ts:177、src/control-server/runner-transport/runner-repository-setup.ts:119: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|191|残す|Credential失効とsetupが重なる場合、失効後の再送で新たな権限変更が生じないことを実DBで確認する。競合中の先行setup自体の拒否はこのテストの保証ではない|tests/integration/runner-repository-setup.test.ts:197、src/control-server/runner-transport/runner-authentication.ts:1084: 判定済み
- CASE|tests/integration/runner-repository-setup.test.ts|211|残す|TASK_READ_CONTEXTがbindingを誤認、変更、または権限喪失後に開示すると読取境界が崩れる|src/control-server/runner-transport/runner-repository-setup.ts:98、tests/integration/runner-repository-setup.test.ts:214: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|13|残す|削除済みRunnerが個人向け一覧に再表示されると利用可能な登録と誤認する|src/control-server/persistence/project-settings-read-repository.ts、tests/unit/runner-registration-removal.test.ts:20、spec/requirements/05-local-runner.md:48: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|43|残す|Cookie認証やCSRF失敗後に削除サービスが呼ばれると第三者による登録失効が可能になる|src/app/api/auth/me/runners/[runnerId]/route-implementation.ts、tests/unit/runner-registration-removal.test.ts:45: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|63|残す|認証済みOwnerを渡さない、または再送時の204が壊れると他人の登録削除や安全な再試行に影響する|src/control-server/runner-transport/runner-registration-removal.ts:101、tests/unit/runner-registration-removal.test.ts:70: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|79|残す|存在しないRunnerと他人のRunnerを区別したりDB例外を露出したりすると情報が漏れる|tests/unit/runner-registration-removal.test.ts:80、src/control-server/runner-transport/runner-registration-removal.ts:114: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|95|残す|所有者不一致時の書込み、またはCredential・Session・両bindingの失効漏れは削除後の利用を許す|src/control-server/runner-transport/runner-registration-removal.ts:23、spec/requirements/05-local-runner.md:70: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|130|残す|実際のPrisma競合形式を再試行しないと並行処理下で登録解除が不要に失敗する|src/control-server/runner-transport/runner-registration-removal.ts:52、tests/unit/runner-registration-removal.test.ts:133: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|149|残す|競合が継続した場合の再試行上限や失敗伝播が壊れると要求が無期限に停滞する|src/control-server/runner-transport/runner-registration-removal.ts:53、tests/unit/runner-registration-removal.test.ts:153: 判定済み
- CASE|tests/unit/runner-registration-removal.test.ts|162|残す|通常DB障害をメッセージだけで競合と誤判定すると不要な再試行と障害の遅延が起きる|src/control-server/runner-transport/runner-registration-removal.ts:57、tests/unit/runner-registration-removal.test.ts:165: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|15|残す|Web availability依存先が拒否風の例外を投げた際に業務拒否と誤分類すると内部障害が隠れる|tests/unit/runner-availability-module-boundary.test.ts:17、src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|28|残す|別ロードされた実Device認証の否認がavailabilityとHTTPを正しく通過せず401にならないと認証失敗を誤処理する|src/app/api/runner/v1/availability/route.ts:9、src/control-server/runner-transport/runner-availability.ts:206、tests/unit/runner-availability-module-boundary.test.ts:39: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|46|残す|実Credential照合失敗・失効・期限切れとDB・時計・HMAC障害を別module間で区別できないと認証拒否と障害が混同される|tests/unit/runner-availability-module-boundary.test.ts:58、src/control-server/runner-transport/runner-authentication.ts:1084: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|77|残す|availability拒否の前に実施したfenceがcommitされると拒否操作に副作用が残る。Repository setupとは別Transaction経路|src/control-server/runner-transport/runner-availability.ts:151、tests/unit/runner-availability-module-boundary.test.ts:86: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|105|残す|不正なFinalizer設定や利用不能transportで送信またはGit操作へ進むと安全停止が壊れる。近接テストは個別操作のエラーを確認するが設定時の送信抑止を代替しない|tests/unit/runner-availability-module-boundary.test.ts:105、tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1299: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|134|統合後削除可|偽造されたtransport errorを正規エラーと誤認すると下流で障害を誤分類する観測は必要。一方、プロパティ属性や可変性の詳細は製品故障との関連が確認できない。削除前に偽造・継承オブジェクトの拒否と正規エラーの受理を既存transportテストへ移す|src/control-server/runner-transport/task-transport.ts:322、src/control-server/runner-transport/task-transport.ts:374、tests/unit/awop-05-11-c1-task-transport.test.ts:246: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|160|残す|既知コードの表示と未知入力の固定fallbackが壊れると障害内容の誤表示や例外値の暗黙変換が起きる|src/control-server/runner-transport/task-transport.ts:378、tests/unit/runner-availability-module-boundary.test.ts:160: 判定済み
- CASE|tests/unit/runner-availability-module-boundary.test.ts|175|削除可|setup依存先が拒否文字列を持つ例外を投げた場合の503と固定応答は既存テストが同じ3種すべてで検査する。routeはmodule固有の例外brandを判定せずcatchするため、別ロード自体は異なる観測を追加しない|tests/unit/runner-repository-setup.test.ts:92、tests/unit/runner-repository-setup.test.ts:104、src/app/api/runner/v1/repository-bindings/route-implementation.ts:35: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|63|残す|instrumentation側の認証と別ロードされた公開Runner routes間でprivate brandが共有されない構成でも、認証済みprincipalの橋渡しが成立する必要がある。この親宣言は子ケースのfixtureと実routeロードを担う|src/instrumentation.ts:178、src/instrumentation.ts:327、tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:114: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|154|残す|公開conversation・finalizer routesが別module発行の正規principalを拒否すると正規操作が利用不能になる|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:143、tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:152: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|157|残す|別ロードされた公開routesが無効Credentialを受け入れるとRunner操作の認証が破られる|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:143、spec/requirements/05-local-runner.md:141: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|161|残す|認証に成功してもProject Scope拒否がFinalizerで無視されると対象外操作に進む。queue側はauthorizeの否認も確認する|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:83、tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:161、spec/requirements/02-project-access.md:115: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|169|残す|同形の偽principalやDeviceのみのprincipalをSession付きScope principalとして投影すると認可を迂回できる|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:169、src/control-server/runner-transport/runner-authentication.ts:1120: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|178|残す|bridgeからの偽造capabilityまたはprojection欠落を公開routesが受け入れると認証境界が破られる|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:178、src/instrumentation.ts:327: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|190|残す|認証結果nullをprojectionへ渡すと依存実装次第で例外や誤認が起き、公開routeが安全な401を返せない|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:190、tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:178: 判定済み
- CASE|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts|199|残す|失効・期限切れCredential、閉じたSession、異なるRunnerや古いRestore Generationを受け入れると既存権限が復活する|tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:199、spec/requirements/05-local-runner.md:48、spec/requirements/10-deployment-and-quality.md:134: 判定済み

## Findings

- 報告（未検証）: 実際のRepository setup routeはinstrumentationからsetupとRunner authenticationを別々に取得し、production compositionはPrisma-backed setupを供給する。独立ロード境界とDB統合の観測は同一ではない（src/app/api/runner/v1/repository-bindings/route.ts:1、src/auth/server-bootstrap.ts:2165）。
- 報告（未検証）: DB統合テストはRUN_DATABASE_INTEGRATIONが有効な場合のみ実行される。本調査では実行しておらず、skipを成功とは扱っていない（tests/integration/runner-repository-setup.test.ts:12）。
- 報告（未検証）: 要件・実装・近接テストの静的照合に基づく削除可否であり、実行結果や全リポジトリの重複不存在を主張するものではない。

## Follow-up

- なし
