# test-case-audit2-cp-live-transport-continuation 実行Summary

- Task: test-case-audit2-cp-live-transport-continuation
- Worker: slot-3
- Attempt: c1e72875-950b-4346-8d13-6083f6b756d0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:11:52.130Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定38宣言を照合し、すべて残すと判断した。C6の多くは製品機能そのものではなく、実Runnerを使う統合テストの診断・安全な証拠出力を検証している。C14にはメモリ実装だけを対象とするケースもあり、本番の永続化経路を検証したという意味ではない。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致。作業ツリーに表示された変更はなかった。
- 固定ソース、指定テスト、関連fixture、要件の読み取り: 実行環境の準備や既存DB・実Appの操作を禁じる契約に従い、テストは実行していない。要件参照の requirements/ は ai-worker-operations-platform のもの。
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|64|残す|実Runnerの固定バンドル内でKeychain bridgeを探す際、パス解決が壊れるとC6が登録前に停止する。空の実行可能ファイルで解決だけを確認しており、bridgeの実動作は検証していない。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1333,1531; tests/integration/awop-05-11-c6-live-transport.test.ts:3857: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|84|残す|登録状態のversionやRunner・所有者・origin・世代が異なる場合、誤って一致と診断すると別登録を使用した証拠になる。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:963; tests/integration/awop-05-11-c6-live-transport.test.ts:4209: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2110|残す|合成Keychain保存失敗の分類が壊れると登録失敗の原因を誤認する。実Keychainの保存成功を検証するケースではない。|tests/integration/awop-05-11-c6-live-transport.test.ts:564,2110; tests/integration/awop-05-11-c6-live-transport-fixture.ts:1466: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2162|残す|Runner起動出力を固定カテゴリへ分類する際、未知の出力をそのまま返すと秘密やパスが診断に漏れる。2202はstageとreasonの検査であり、カテゴリ分類は代替しない。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1729; tests/integration/awop-05-11-c6-live-transport.test.ts:1929,2202: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2202|残す|起動stage・reasonの不正値や複数行の優先順位を誤ると、故障箇所の診断が誤る。2162のカテゴリ検査では代替できない。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1701; tests/integration/awop-05-11-c6-live-transport.test.ts:1929,2162: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2282|残す|許可された起動行と不正行が混在する場合に、未知の値・URL・パス・秘密が診断へ混入することを防ぐ。2162の単一未知出力とは条件が異なる。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1701; tests/integration/awop-05-11-c6-live-transport.test.ts:2162,2282: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2326|残す|Credential Authorityの状態と後続の起動失敗が同時に出る場合、それぞれを区別しないと診断が誤る。未知の生値を出さないことも確認する。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1689,1701; tests/integration/awop-05-11-c6-live-transport.test.ts:1929: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2386|残す|Credential reason codeを分類する際、未知値や余分な文字を許容すると不正な診断や秘密の露出につながる。2326は状態と起動失敗の分離を扱う。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1689; tests/integration/awop-05-11-c6-live-transport.test.ts:2326,2386: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2424|残す|子プロセスが早期終了した際、終了情報とRoute進捗を安全な診断へまとめられないとC6失敗の原因が分からず、生出力を含めると秘密が漏れる。単体分類だけの2162とは経路が異なる。|tests/integration/awop-05-11-c6-live-transport.test.ts:1929,1968,2162,2424; tests/integration/awop-05-11-c6-live-transport-fixture.ts:1609: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2509|残す|Credential Routeの応答が不正またはmetadataを含む場合、分類の誤りは故障診断を狂わせ、生応答の露出はcredential漏えいにつながる。応答bodyが消費されないことも確認する。|tests/integration/awop-05-11-c6-live-transport.test.ts:1387,1444,1619,2509,3931: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2670|残す|Session・claim・heartbeat・ResultのRoute進捗を取り違えると、実Runnerの停止位置を誤認する。2509のcredential応答分類とは対象が異なる。|tests/integration/awop-05-11-c6-live-transport.test.ts:1619,1875,2509,2670,3931: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2728|残す|拒否されたSession接続も後続Resultとの照合に必要だが、その識別子を診断に出すと情報が漏れる。2753は記録済み接続とResultの照合を検査する。|tests/integration/awop-05-11-c6-live-transport.test.ts:1692,1816,2728,2753: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2753|残す|ResultのSessionを過去のaccepted・rejected接続やclaimと照合する際、別接続や後の接続を誤認すると失敗原因の診断を誤る。|tests/integration/awop-05-11-c6-live-transport.test.ts:1775,1801,1816,2753: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2841|残す|複数接続や遅延応答があるときのingress順とSession位置の分類が壊れると、Resultがどの接続に属したかを誤診する。2753のaccepted・rejected照合とは観測が異なる。|tests/integration/awop-05-11-c6-live-transport.test.ts:1754,1816,2753,2841: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2959|残す|Resultに関するDB上のSession状態を診断する際、未知状態や別Runnerを誤分類すると失敗原因を誤認し、識別子を出力すると情報が漏れる。|tests/integration/awop-05-11-c6-live-transport.test.ts:1471,2025,2959: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2990|残す|Result要求の形式・digest・credential・identity・エラー分類が壊れると不正要求の診断を誤り、生payloadやcredentialが漏れる可能性がある。診断fixtureの検査であり製品Routeの認可テストではない。|tests/integration/awop-05-11-c6-live-transport.test.ts:1508,1548,1598,1619,2990,3931: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3211|残す|Task結果の状態・終了・時間を固定クラスへ落とせないと診断が誤り、未知値を出せば秘密やパスが漏れる。3258はdisabled理由の別ケース。|tests/integration/awop-05-11-c6-live-transport.test.ts:486,533,3211,3258,4333: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3258|残す|disabled Task結果の許可された理由と未知理由を区別できないと停止原因を誤認し、生の理由を出せば秘密が漏れる。3211は一般状態と時間を検査する。|tests/integration/awop-05-11-c6-live-transport.test.ts:486,533,3211,3258; tests/integration/awop-05-11-c6-live-transport-fixture.ts:178: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3313|残す|Operation Journalに未知形状や秘密を含む結果があるとき、対象operationの固定分類だけを出さなければ誤診や情報漏えいにつながる。Task結果の直接分類とは入力経路が異なる。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1020,1033,1102; tests/integration/awop-05-11-c6-live-transport.test.ts:3313,4317: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3451|残す|VM fixture IDや必須ローカル入力の検証が壊れると、意図しない引数でRunnerを開始するか、必要なfixtureを使えずC6が失敗する。|tests/integration/awop-05-11-c6-live-transport.test.ts:200,224,3451: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3517|残す|Result待ちが短すぎるとVM起動とTask実行中に偽のタイムアウトとなり、長すぎると全体タイムアウト内で診断できない。定数の関係を検証しており実測性能を保証しない。|tests/integration/awop-05-11-c6-live-transport.test.ts:131,3517,4278: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3529|残す|生成したTask payloadが追跡済みfixture scriptを指さないと、実Runnerで意図したheartbeat観測用Taskを実行できない。|tests/integration/awop-05-11-c6-live-transport.test.ts:181,3529; tests/integration/awop-05-11-c6-live-transport-fixture.ts:34,1791: 残す
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3655|残す|WorktreeやRepository Bindingの状態を誤分類するとTask準備失敗を誤診し、ローカル情報を診断に出すおそれがある。実Runnerの処理そのものではなくfixtureの診断経路を検証する。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1176,1205,1263,1273; tests/integration/awop-05-11-c6-live-transport.test.ts:3655,4321: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|93|残す|認証Sessionに結び付いたclaimとResultの正常処理、および同一Result再送時の二重適用防止を確認する。134の同時受信とは順次再送という違いがある。|src/control-server/runner-transport/request-conversation-transport.ts:498,597; tests/unit/awop-09-21-c14-conversation-transport.test.ts:93,134; requirements/03-request-contract.md:80,82: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|134|残す|メモリ経路でhandler実行中に同じResultを同時受信すると、二重適用が起き得る。93の完了後再送ではこの競合を検出できない。|src/control-server/runner-transport/request-conversation-transport.ts:597; tests/unit/awop-09-21-c14-conversation-transport.test.ts:93,134; requirements/10-deployment-and-quality.md:112: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|168|残す|別commandが使用中のResult IDを同時に使うと、結果の誤関連付けや二重適用が起き得る。134は同一commandの重複受信である。|src/control-server/runner-transport/request-conversation-transport.ts:413,417,421; tests/unit/awop-09-21-c14-conversation-transport.test.ts:134,168: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|213|残す|メモリ経路でhandlerが失敗した後、同一Resultを再試行できなければ結果が処理されない。470は永続storeのreservation解放を模擬しており、同じ経路ではない。|src/control-server/runner-transport/request-conversation-transport.ts:597; tests/unit/awop-09-21-c14-conversation-transport.test.ts:213,470; requirements/03-request-contract.md:80: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|231|残す|古いSessionのclaimを拒否し、別Sessionにメモリ上のcommandを渡さない。Session変更時に誤ったRunnerへ処理を委譲する故障を検出する。|src/control-server/runner-transport/request-conversation-transport.ts:498,560; tests/unit/awop-09-21-c14-conversation-transport.test.ts:231,665; requirements/03-request-contract.md:80: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|261|残す|古いSessionまたは別ProjectのResultをhandler前に拒否しなければ、権限境界を越えて結果を適用し得る。231はclaimの検査である。|src/control-server/runner-transport/request-conversation-transport.ts:597,610,619; tests/unit/awop-09-21-c14-conversation-transport.test.ts:231,261: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|282|残す|永続storeの入力・binding・identity・予期しないエラーをtransport結果に変換できないと、利用者に誤った失敗状態が返る。303は同じmessageのエラーの由来を検査する。|src/control-server/runner-transport/request-conversation-transport.ts:211,222,236; tests/unit/awop-09-21-c14-conversation-transport.test.ts:282,303: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|303|残す|store由来でない例外が同じmessageを持つ場合、入力不正と誤認せずunavailableにする。282のcode別変換では由来の取り違えを検出できない。|src/control-server/runner-transport/request-conversation-transport.ts:211,222; src/control-server/persistence/request-conversation-operation-repository.ts:112; tests/unit/awop-09-21-c14-conversation-transport.test.ts:282,303: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|326|残す|メモリstoreで同一commandを再保存・再取得し、内容が違えば競合にする。壊れると再送の再利用または内容衝突の検出が失われる。351はsender経由の内容衝突であり再取得を検証しない。|src/control-server/runner-transport/request-conversation-transport.ts:303,349,365; tests/unit/awop-09-21-c14-conversation-transport.test.ts:326,351; requirements/03-request-contract.md:82: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|351|残す|同じidempotency keyを異なる内容でsenderから再利用した場合、競合を返さなければ別の会話commandを既存操作として扱い得る。326はstore直接操作を含む。|src/control-server/runner-transport/request-conversation-transport.ts:365,370,441; tests/unit/awop-09-21-c14-conversation-transport.test.ts:326,351; requirements/03-request-contract.md:82: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|371|残す|JSONBから返る同一Resultのkey順が変わっても重複として扱わなければ、正当な再送が競合になり得る。93の再送はkey順変更を含まない。|src/control-server/runner-transport/request-conversation-transport.ts:176,189; tests/unit/awop-09-21-c14-conversation-transport.test.ts:93,371; requirements/10-deployment-and-quality.md:112: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|470|残す|永続storeのsave・completeまたはhandlerが失敗した場合にreservationを解放しなければ、Resultの再処理が妨げられる。213はメモリhandler失敗後の再試行である。|src/control-server/runner-transport/request-conversation-transport.ts:643,648,662; tests/unit/awop-09-21-c14-conversation-transport.test.ts:213,470; src/control-server/request/request-production-composition.ts:625: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|542|残す|送信前に所有者・Project binding・世代・Sessionが変わった場合、検証を欠くと失効した対象へcommandを保存し得る。読み取り順そのものは実装詳細なので、将来整理する場合も各不一致で保存されない観測を維持する。|src/control-server/runner-transport/request-conversation-transport.ts:441,445,467; src/control-server/request/request-production-composition.ts:625; tests/unit/awop-09-21-c14-conversation-transport.test.ts:542; requirements/03-request-contract.md:82: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|614|残す|保存後からclaim前に対象の所有者・状態・binding・世代・Sessionが変わると、再検証なしでは失効したcommandが渡され得る。メモリと永続候補の両経路を扱い、542の保存前検証とは時点が異なる。読み取り順だけに依存するassertionは本質ではない。|src/control-server/runner-transport/request-conversation-transport.ts:255,503,518,560; tests/unit/awop-09-21-c14-conversation-transport.test.ts:542,614; requirements/03-request-contract.md:82: 残す
- CASE|tests/unit/awop-09-21-c14-conversation-transport.test.ts|665|残す|永続commandについてRunnerが再接続したとき、現在対象を再検証した新Sessionにclaimを結び直せなければ処理が停滞し得る。231のメモリcommandでは新Sessionへの引渡しを拒否しており、代替にならない。|src/control-server/runner-transport/request-conversation-transport.ts:503,518,533; src/control-server/persistence/request-conversation-operation-repository.ts:731; tests/unit/awop-09-21-c14-conversation-transport.test.ts:231,665: 残す

## Findings

- 報告（未検証）: C6の診断テストは、製品挙動の代替検証ではなく、実Runner統合テストの失敗時に原因を分類し、秘密やローカル情報を出さないための検証である。
- 報告（未検証）: C14のメモリstoreを使うテストだけでは、本番compositionが選ぶ永続repositoryのDB競合やトランザクションを証明できない。
- 報告（未検証）: 542行と614行の読み取り順に関するassertionは実装順序に敏感である。対象の不一致を拒否する観測まで削除できる根拠にはならない。

## Follow-up

- なし
