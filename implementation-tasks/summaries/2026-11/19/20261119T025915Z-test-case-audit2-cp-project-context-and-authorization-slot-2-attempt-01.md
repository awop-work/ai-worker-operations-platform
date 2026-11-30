# test-case-audit2-cp-project-context-and-authorization 実行Summary

- Task: test-case-audit2-cp-project-context-and-authorization
- Worker: slot-2
- Attempt: 487f7a70-b8a3-424c-bab6-be3a9dfc1b61
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:59:15.622Z

## 実行結果

指定39宣言を固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で静的に確認した。Browser scopeと共通middlewareは、調査したsrc内で製品側の呼出しを確認できず、その経路に依存するケースの一部は削除可否を未判定とした。実DBテストやアプリは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/unit/project-scope-browser.test.ts|294|未判定|検証済みSessionと認可結果をD0へ渡す接続が壊れると主体・対象が変わり得るが、製品呼出しを確認できていない|tests/unit/project-scope-browser.test.ts:294、src/control-server/authorization/project-scope-browser.ts:260: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|323|削除可|同じcanonical Sessionの成功結果は294でも主体・Project・操作・Generationを観測する。requestの既定値が同じSESSIONであり独立した入力差がない|tests/unit/project-scope-browser.test.ts:30、tests/unit/project-scope-browser.test.ts:294、tests/unit/project-scope-browser.test.ts:323: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|340|未判定|旧Session投影の拒否が壊れると境界が必要な検証済みSessionの形を受け入れなくなるが、その投影が製品経路に到達可能か未確認|tests/unit/project-scope-browser.test.ts:340、src/control-server/authorization/project-scope-browser.ts:137: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|361|未判定|Project別Role、失効Membership、期限切れSession、Generation、越境Recordの再判定が壊れると他Projectへのアクセスにつながる。偽DBによる接続確認であり実DBの代替ではないが、Browser scope自体の製品接続が未確認|tests/unit/project-scope-browser.test.ts:361、tests/integration/awop-02-07-project-scope.test.ts:1127、src/control-server/authorization/project-scope-browser.ts:334: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|457|削除可|偽認可portを許可から拒否に切り替える観測は、同じBrowser scopeを通じてA許可・B拒否を確認する361で代替できる。361は実DB検証ではない|tests/unit/project-scope-browser.test.ts:457、tests/unit/project-scope-browser.test.ts:375: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|474|未判定|越境Record、不明操作、古いGeneration、不正Sessionの拒否が壊れると他Projectへのアクセスや無効Sessionの利用につながるが、対象adapterの製品接続が未確認|tests/unit/project-scope-browser.test.ts:474、src/control-server/authorization/project-scope-browser.ts:175: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|499|未判定|異なるProjectや偽造Contextを認可結果として受理すると境界を越えるが、偽portの結果が製品経路で生じ得るか未確認|tests/unit/project-scope-browser.test.ts:499、src/control-server/authorization/project-scope-browser.ts:210: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|513|未判定|異なるUserの認可結果やbackend例外の処理が壊れると別主体の許可または内部情報の露出につながるが、対象adapterの製品接続が未確認|tests/unit/project-scope-browser.test.ts:513、src/control-server/authorization/project-scope-browser.ts:210: 静的照合
- CASE|tests/unit/project-scope-browser.test.ts|530|未判定|クライアント指定Roleが認可判断に渡ると権限を偽装できる。下層でも同じ入力を拒否するが、Browser adapterの製品接続が未確認|tests/unit/project-scope-browser.test.ts:530、tests/unit/project-authorization.test.ts:421、src/control-server/authorization/project-scope-browser.ts:175: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|213|残す|有効なRunnerの主体、Project、操作、Generationの伝達が壊れると正当な操作が拒否されるか別主体で扱われる。fake DBを使い実DBは確認しない|tests/unit/project-scope-runner.test.ts:213、src/control-server/authorization/project-scope-runner.ts:634、src/auth/server-runtime-owner.ts:449: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|227|残す|ACTIVE MemberとAdminの作成を許しViewerや脱退者を拒否する分岐が壊れると作成不能または権限外作成になる|tests/unit/project-scope-runner.test.ts:227、src/control-server/authorization/project-scope-runner.ts:626、spec:requirements/02-project-access.md:83: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|251|残す|Runner失効、Session停止、Generation変更、Binding不一致、脱退後の再判定が壊れると古い権限や別Projectで操作できる。偽DBであり実DBの代替ではない|tests/unit/project-scope-runner.test.ts:251、src/control-server/authorization/project-scope-runner.ts:519、spec:requirements/02-project-access.md:115: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|285|残す|偽Principal、不明操作、越境Recordやcredential付き入力が受理されると不正な主体・対象で認可され得る。server read前の拒否も確認する|tests/unit/project-scope-runner.test.ts:285、src/control-server/authorization/project-scope-runner.ts:548: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|320|残す|verifierが別ownerを返した場合に保存済みRunnerとの照合が壊れると他人のProject権限で操作できる。285の入力偽造とは検証後の投影が異なる|tests/unit/project-scope-runner.test.ts:320、tests/unit/project-scope-runner.test.ts:285、src/control-server/authorization/project-scope-runner.ts:519: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|331|未判定|verifier結果にcredentialが混入した場合の拒否とPrincipal生成API不在を確認するが、実verifierがその形を返し得るか、他の公開経路で秘密値が露出するかを確認できていない|tests/unit/project-scope-runner.test.ts:331、src/control-server/authorization/project-scope-runner.ts:548: 静的照合
- CASE|tests/unit/project-scope-runner.test.ts|350|残す|一度許可したcapabilityのverifier失効後も再利用されると権限失効が効かない。251はDB状態の失効でありverifier側失効とは異なる|tests/unit/project-scope-runner.test.ts:350、tests/unit/project-scope-runner.test.ts:251、src/auth/server-runtime-owner.ts:449: 静的照合
- CASE|tests/unit/project-context.test.ts|28|未判定|発行済みContextからProject predicateを作れない、または変更可能になると照会範囲を誤り得るが、各helperの製品利用と代替観測の対応が不足する|tests/unit/project-context.test.ts:28、src/control-server/persistence/project-context.ts:102、src/control-server/persistence/project-context.ts:187: 静的照合
- CASE|tests/unit/project-context.test.ts|42|残す|未発行・複製Contextを信用すると呼出し側が任意ProjectのDB処理を開始できる。下流repositoryの偽Context拒否も確認できる|tests/unit/project-context.test.ts:42、tests/unit/project-context.test.ts:142、src/control-server/persistence/project-context.ts:116: 静的照合
- CASE|tests/unit/project-context.test.ts|68|残す|不在または別Projectの参照を受け入れると越境し、例外にIDを含めると他Projectの存在が漏れる|tests/unit/project-context.test.ts:68、src/control-server/persistence/project-context.ts:150、spec:requirements/02-project-access.md:117: 静的照合
- CASE|tests/unit/project-context.test.ts|98|統合後削除可|親または子が別Projectなら拒否し両方一致なら成功する。68は子不一致と欠落を確認するが親不一致と成功を確認しないため、その2観測を68に移してから削除する|tests/unit/project-context.test.ts:68、tests/unit/project-context.test.ts:98、src/control-server/persistence/project-context.ts:167: 静的照合
- CASE|tests/unit/project-context.test.ts|130|未判定|空文字・空白・長さ境界のProject IDを受理すると不正なscopeが作られ得るが、実際の入力経路で到達可能な値と上流の検証範囲を確認できていない|tests/unit/project-context.test.ts:130、src/control-server/persistence/project-context.ts:102: 静的照合
- CASE|tests/unit/project-context.test.ts|142|残す|偽Contextで仕様レビューの保存・照会がDBまで到達すると任意Projectを照会・変更し得る。fake DBでアクセス前拒否を観測し、実DBの越境結果とは別の確認である|tests/unit/project-context.test.ts:142、src/control-server/request/request-production-composition.ts:653、tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:603: 静的照合
- CASE|tests/unit/project-context.test.ts|167|未判定|アクセサ入力の実行と偽装例外の分類を確認するが、外部入力がrepositoryまでアクセサ付きオブジェクトとして到達可能か未確認|tests/unit/project-context.test.ts:167、src/control-server/request/request-production-composition.ts:653: 静的照合
- CASE|tests/unit/project-authorization.test.ts|239|残す|同一UserのProjectごとの管理Role解決とPermission照会が混ざると別Projectの権限を使える。fake DBによる照会条件の観測であり実DB検証ではない|tests/unit/project-authorization.test.ts:239、src/auth/server-bootstrap.ts:829、spec:requirements/02-project-access.md:115: 静的照合
- CASE|tests/unit/project-authorization.test.ts|311|残す|Sessionの本人不一致、期限切れ、古いGenerationを通すと他人や失効済みSessionでMembershipを使える|tests/unit/project-authorization.test.ts:311、src/control-server/authorization/project-authorization.ts:404、src/auth/server-bootstrap.ts:829: 静的照合
- CASE|tests/unit/project-authorization.test.ts|363|残す|非参加、脱退、失効、関係不一致、未知Roleを許可するとProject境界を越える。Browser scopeの361は関係不一致と未知Roleを観測しない|tests/unit/project-authorization.test.ts:363、tests/unit/project-scope-browser.test.ts:361、spec:requirements/02-project-access.md:117: 静的照合
- CASE|tests/unit/project-authorization.test.ts|421|残す|不明操作やクライアント指定Roleを認可lookupに通すと権限を偽装し得る。Browser adapterの同種検査とは製品で直接使われる下層境界が異なる|tests/unit/project-authorization.test.ts:421、tests/unit/project-scope-browser.test.ts:530、src/auth/server-bootstrap.ts:829: 静的照合
- CASE|tests/unit/project-authorization.test.ts|440|残す|存在しないまたは無効なPermissionで既定RoleへフォールバックするとViewerに管理・実行を許可し得る|tests/unit/project-authorization.test.ts:440、src/control-server/authorization/project-authorization.ts:404、spec:requirements/02-project-access.md:69: 静的照合
- CASE|tests/unit/project-authorization.test.ts|463|残す|旧カスタムPermissionが固定管理Roleの判定を上書きするとMemberが作成・実行できないかViewerが作成できる|tests/unit/project-authorization.test.ts:463、spec:requirements/02-project-access.md:69、spec:requirements/02-project-access.md:83: 静的照合
- CASE|tests/unit/project-authorization.test.ts|498|残す|未発行ContextでPermissionを照会したり別Projectの返却値を受け入れたりすると認可範囲が混ざる。fake DBでありDB自体の一意制約は検証しない|tests/unit/project-authorization.test.ts:498、src/control-server/persistence/project-context.ts:116: 静的照合
- CASE|tests/unit/project-authorization.test.ts|538|未判定|永続化例外を正規化せず返すとDB詳細が漏れ得るが、製品入口の例外処理がこの内部例外をどの応答へ変換するか未確認|tests/unit/project-authorization.test.ts:538、src/auth/server-bootstrap.ts:829: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|211|未判定|BrowserとRunnerの共通envelope認可が壊れると正当な操作が通らないか主体・Generationが変わり得るが、このmiddlewareの製品呼出しを確認できていない|tests/integration/awop-09-01-auth-scope.test.ts:211、src/control-server/api/internal-api-auth.ts:654: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|244|未判定|middleware作成後にboundaryを差し替えると現在のauthorizeとhandleを使うことを検証するが、製品で差替えを行う利用者または必要性を確認できていない|tests/integration/awop-09-01-auth-scope.test.ts:244、src/control-server/api/internal-api-auth.ts:654: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|277|未判定|別Project・未参加の拒否時にcallbackが動くと越境変更になる。scopeはfakeであり実DBや製品endpointの接続は観測しない|tests/integration/awop-09-01-auth-scope.test.ts:277、src/control-server/api/internal-api-auth.ts:666、spec:requirements/02-project-access.md:117: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|334|未判定|Session欠落、未参加、Runner失効で異なる公開拒否が返ると状態を推測できる。fake境界での確認で、製品endpointへの接続が未確認|tests/integration/awop-09-01-auth-scope.test.ts:334、src/control-server/api/internal-api-auth.ts:431、spec:requirements/02-project-access.md:117: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|402|未判定|不正Versionや過大・不正Payloadを認証前に拒否できないと不要な認証処理や情報露出につながるが、middlewareの製品呼出しが未確認|tests/integration/awop-09-01-auth-scope.test.ts:402、src/control-server/api/internal-api-auth.ts:297、src/control-server/api/internal-api-auth.ts:497: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|463|未判定|状態を持つtoJSONが複数回評価されると検査対象と認可後Payloadが食い違うが、製品入力がこのオブジェクト形で到達できるか未確認|tests/integration/awop-09-01-auth-scope.test.ts:463、src/control-server/api/internal-api-auth.ts:297: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|480|未判定|Protocol validatorの予期しない例外が漏れると内部情報が露出し得るが、製品接続と実validatorで例外が起きる条件が未確認。子プロセスとmodule mockを使うテストである|tests/integration/awop-09-01-auth-scope.test.ts:480、src/control-server/api/internal-api-auth.ts:297: 静的照合
- CASE|tests/integration/awop-09-01-auth-scope.test.ts|518|未判定|古いGenerationまたは偽造scope結果でcallbackが動くと失効後・別主体の変更が発生し得るが、対象middlewareの製品呼出しは未確認|tests/integration/awop-09-01-auth-scope.test.ts:518、src/control-server/api/internal-api-auth.ts:329、src/control-server/api/internal-api-auth.ts:354: 静的照合

## Findings

- 報告（未検証）: 観測: 指定HEADは固定コミットと一致した。tests/integration/awop-02-07-project-scope.test.ts:1127 のBrowser／Runner scopeとQueue・Artifactの結合テストは実DBを使うが、専用DBの条件を満たさない場合はskipされる。今回実行していない。
- 報告（未検証）: 観測: src内の検索ではcreateBrowserProjectScopeAuthorizationとcreateInternalApiAuthMiddlewareの製品側呼出しを確認できなかった。一方、Runner scopeとProject authorizationには製品側構成がある。検索結果だけでは公開契約や将来の利用条件を確定できない。
- 報告（未検証）: 提案: 323と457は記載した既存観測を維持したまま削除できる。98は親不一致と正常系を68に移した後に削除できる。
- 報告（未検証）: 未解決: 未判定ケースの確定には、Browser scopeと共通middlewareの正式な製品組込み位置、外部入力の実際の表現、および公開応答までの例外変換の確認が必要。

## Follow-up

- Browser scopeおよびinternal API middlewareの製品利用の正本、または製品未接続と判断できる根拠を提示する。
- 未判定のアクセサ・状態付きPayload・verifier投影について、製品入力経路と呼出し側契約を確認する。
