# test-case-audit2-runner-conversation-composition-and-bridges 実行Summary

- Task: test-case-audit2-runner-conversation-composition-and-bridges
- Worker: slot-1
- Attempt: 73b33e0c-5e01-44f3-9c44-69b9981df583
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:49:43.675Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定36宣言を読み取り専用で照合した。34宣言は残し、内部構成の不正値だけを扱う2宣言は削除可能と判断した。動的生成ケースと親テスト内のサブテストは宣言単位で判定した。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-21-c3-runner-conversation-host.test.ts|122|残す|Hostの二重startやWeb配送の接続が壊れるとポーリングが重複するか結果が届かない。近接Integrationは実配送を通すが二重startを検証しない|src/runtime/runner-conversation-production-host.ts:180、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:325: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-host.test.ts|150|残す|Journal設定が欠落したHostが揮発性Journalへ黙って移行すると再起動後に処理を重複実行し得る|src/runtime/runner-conversation-production-host.ts:127、tests/unit/awop-09-21-c3-runner-conversation-host.test.ts:150: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-host.test.ts|164|残す|Host再生成時に永続Journalを再利用できなければ同じ操作が再実行される。テストは同一Sessionでの再生成でありSession変更を伴う再接続自体の検証ではない|src/runtime/runner-conversation-production-host.ts:154、tests/unit/awop-09-21-c3-runner-conversation-host.test.ts:184: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-host.test.ts|209|残す|LifecycleがHostと異なるSupervisorを公開するとCLIとWebで状態やJournalが分離する。近接Integrationの成功経路は参照同一性を直接検査しない|src/runtime/main.ts:578、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:246: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-host.test.ts|238|残す|登録CLI操作からHostへの受け渡しが壊れるとCLI会話が実行できない。Bridge Integrationは別のShell経路を通る|src/runtime/cli.ts:141、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:345: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-host.test.ts|293|削除可|内部Host構築に空オブジェクトを渡す防御的な異常系で、現行のインストール入口はSession・Supervisor・Transportを構成する。利用者入力がこの空構成になる製品経路は確認できず、例外文言の維持だけでは独立した製品検証にならない|src/runtime/runner-conversation-production-host.ts:135、src/runtime/remote-cancel-production-host.ts:1111、src/runtime/remote-cancel-production-host.ts:1129: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts|91|残す|Web claimと結果配送の認証・Session結合が壊れると会話が届かないか異なるSessionに配送される。HostテストはTransportを代用している|src/transport/conversation-transport-http.ts:480、tests/unit/awop-09-21-c3-runner-conversation-host.test.ts:123: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts|184|残す|配送時の認証拒否で応答本文を例外に残すと機微情報が流出し、無条件再試行は拒否を増幅する|src/transport/conversation-transport-http.ts:419、tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts:203: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts|215|残す|Restore Generationが古い結果を送信すると復旧後のSessionに旧結果を混入させ得る|src/transport/conversation-transport-http.ts:489、tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts:228: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts|244|残す|一時的な配送失敗後に成功・安全停止の結果を別Identityで再送すると重複や結果欠落を招く。2種類のstatusを生成する1宣言|src/transport/conversation-transport-http.ts:480、tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts:243: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts|272|残す|通信断が続くか再試行中にSessionが変わると、無制限再試行や旧Sessionへの配送が起き得る|src/transport/conversation-transport-http.ts:510、tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts:273: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts|288|残す|応答しない配送要求を中断できなければ処理が停滞し、タイムアウト後の再試行は結果不明の送信を重ね得る|src/transport/conversation-transport-http.ts:419、tests/unit/awop-09-21-c3-runner-conversation-transport.test.ts:295: 読み取り照合
- CASE|tests/unit/request-context-workspace.test.ts|22|残す|RequestとMapを子プロセス用Workspaceへ保存する際、欠落や権限の誤りがあると会話品質の低下や情報露出につながる|src/runtime/cli-adapters/request-context-workspace.ts:55、src/runtime/cli-adapters/local-cli-adapter.ts:696: 読み取り照合
- CASE|tests/unit/request-context-workspace.test.ts|50|残す|秘密候補やサイズ超過のSnapshotで検証前にWorkspaceを作ると不要な機微情報が残り得る|src/runtime/cli-adapters/request-context-workspace.ts:41、tests/unit/request-context-workspace.test.ts:53: 読み取り照合
- CASE|tests/unit/request-context-workspace.test.ts|62|残す|途中の書き込み失敗時に一時Workspaceが残ると会話やMapがディスクに残留する|src/runtime/cli-adapters/request-context-workspace.ts:55、src/runtime/cli-adapters/request-context-workspace.ts:90: 読み取り照合
- CASE|tests/unit/request-context-workspace.test.ts|73|残す|準備中の中断後に部分Workspaceを返すか残すと停止済み処理が情報を使い続けるかデータが残留する|src/runtime/cli-adapters/request-context-workspace.ts:59、tests/unit/request-context-workspace.test.ts:80: 読み取り照合
- CASE|tests/unit/request-context-workspace.test.ts|84|残す|追加Contextのシリアライズ結果が検査後に変化すると検査を通らない値が子プロセスへ渡る。実装は検査した文字列を再利用する|src/runtime/cli-adapters/request-context-workspace.ts:45、src/runtime/cli-adapters/request-context-workspace.ts:70: 読み取り照合
- CASE|tests/unit/request-context-workspace.test.ts|101|残す|Map未提供理由の省略と各状態がindexから消えると子プロセスが異なるSnapshotを読む。4条件を生成する1宣言で、再構成の検証先は製品CLIではなくテストFixture|src/runtime/cli-adapters/request-context-workspace.ts:81、tests/unit/request-context-workspace.test.ts:100、tests/fixtures/request-context-reader.ts:1: 読み取り照合
- CASE|tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts|83|残す|Ownerの選択が片方のCLIに正しく接続されないとそのCLIで会話できない。Integrationは広い経路を通るがこのUnitは両選択の構成と応答を局所的に検査する|src/runtime/cli-adapters/runner-owner-cli-composition.ts:137、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:61: 読み取り照合
- CASE|tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts|99|残す|未対応ProviderやProject・Credential由来の選択を許すとOwner設定境界が崩れる。子環境を検査するIntegrationは選択入力の拒否を代替しない|src/runtime/cli-adapters/runner-owner-cli-composition.ts:96、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:460: 読み取り照合
- CASE|tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts|143|残す|CLI未導入または未認証の際に実行を開始すると利用不能状態を正しく通知できない|src/runtime/cli-adapters/runner-owner-cli-composition.ts:145、tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts:151: 読み取り照合
- CASE|tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts|168|残す|秘密候補・過大Contextを渡すか失敗後の所有状態を解放できないと情報漏えいまたは以後の会話不能を招く|src/runtime/cli-adapters/runner-owner-cli-composition.ts:145、tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts:177: 読み取り照合
- CASE|tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts|204|削除可|getter付き内部設定は現行のOwner選択入口から確認できず、実際の選択値と許可フィールドの拒否は99行のケースが扱う。getterを呼ばないという性質自体に対応する利用者入力経路は確認できない|src/runtime/cli-adapters/runner-owner-cli-composition.ts:73、src/runtime/remote-cancel-production-host.ts:933、tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts:99: 読み取り照合
- CASE|tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts|61|残す|インストール構成で選択CLI・Session・Host・WebとCLIをつなげないと利用者の会話が完了しない。345と410のサブテストを含む親宣言|src/runtime/remote-cancel-production-host.ts:933、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:262、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:325: 読み取り照合
- CASE|tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts|345|残す|ローカルBridgeが稼働中HostとSessionを共有しなければCLI結果が配送されないか別Sessionになる。親テストの直接Shell呼び出しはBridgeを通らない|src/runtime/remote-cancel-production-host.ts:2024、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:262: 読み取り照合
- CASE|tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts|410|残す|選択CLIの応答に危険なPathや秘密候補が混入した場合、Host・Journal・配送を通じて外部へ漏れ得る。曖昧・失効Rootも含め両Providerで検査する|src/runtime/runner-conversation-production-host.ts:288、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:420、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:454: 読み取り照合
- CASE|tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts|460|残す|子プロセス入力や環境に不要なProvider認証情報が渡ると外部AIに漏れ得る。現行テストは親環境へ合成秘密を注入していないため、継承除去の実証としては不足する|src/runtime/cli-adapters/local-cli-adapter.ts:136、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:471、requirements/10-deployment-and-quality.md:101: 読み取り照合
- CASE|tests/unit/installed-conversation-cli-supervisor.test.ts|14|残す|登録・所有者・許可・停止の変化を再確認せず実行すると古い権限や別ProjectのRootを使い得る。複数Binding時の中立Rootも含む|src/runtime/runner-conversation-production-host.ts:230、src/runtime/runner-conversation-production-host.ts:274、tests/unit/installed-conversation-cli-supervisor.test.ts:80: 読み取り照合
- CASE|tests/unit/installed-conversation-cli-supervisor.test.ts|105|残す|実行重複や停止時のAdapter所有が壊れると子プロセスが残るか同時実行される。検査中の停止を扱う188行とは実行段階が異なる|src/runtime/runner-conversation-production-host.ts:308、tests/unit/installed-conversation-cli-supervisor.test.ts:151: 読み取り照合
- CASE|tests/unit/installed-conversation-cli-supervisor.test.ts|162|残す|登録Identityの変更後に可用性検査が準備やCLI検査を続けると旧登録に基づく操作が起きる|src/runtime/runner-conversation-production-host.ts:230、src/runtime/runner-conversation-production-host.ts:246: 読み取り照合
- CASE|tests/unit/installed-conversation-cli-supervisor.test.ts|188|残す|可用性検査の準備中に停止した場合にCLI検査が始まると停止後もプロセスが起動し得る。105行は応答実行中の停止|src/runtime/runner-conversation-production-host.ts:246、tests/unit/installed-conversation-cli-supervisor.test.ts:206: 読み取り照合
- CASE|tests/unit/runner-conversation-repositories.test.ts|32|残す|単一の許可済みRepositoryを実際の子プロセスが読めない、または他Project・Owner・世代を受け入れると会話の根拠または認可境界が壊れる|src/runtime/runner-conversation-production-host.ts:237、src/runtime/runner-conversation-production-host.ts:300、tests/unit/runner-conversation-repositories.test.ts:39: 読み取り照合
- CASE|tests/unit/runner-conversation-repositories.test.ts|65|残す|準備中の許可撤回や停止を見逃すと権限失効後に実行する。存在しないRootでは中立Workspaceに退避する挙動も確認する|src/runtime/runner-conversation-production-host.ts:294、tests/unit/runner-conversation-repositories.test.ts:72: 読み取り照合
- CASE|tests/unit/runner-conversation-repositories.test.ts|84|残す|呼び出し元の実行MetadataでBinding所有Rootを置換できると未許可ディレクトリでCLIを起動し得る|src/runtime/cli-adapters/runner-owner-cli-composition.ts:129、tests/unit/runner-conversation-repositories.test.ts:88: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-cli.test.ts|54|残す|CLIのJSON入力解析が壊れると会話を開始できず、不正JSONを受理すれば誤った操作を渡す。なお現行assertionは失敗時に入力を表示しないことまでは検証していない|src/runtime/cli.ts:1、tests/unit/awop-09-21-c3-runner-conversation-cli.test.ts:54、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:363: 読み取り照合
- CASE|tests/unit/awop-09-21-c3-runner-conversation-cli.test.ts|70|残す|CLIが境界を複数回呼ぶと操作が重複し、結果以外を標準出力へ混ぜると呼び出し元が結果を解析できない|tests/unit/awop-09-21-c3-runner-conversation-cli.test.ts:90、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:362: 読み取り照合

## Findings

- 報告（未検証）: Integrationの61行は345行と410行のサブテストを含む。親を削除すると両方も失われるため、判定は独立したテストファイルとして削除できるという意味ではない。
- 報告（未検証）: Integrationの460行は認証情報の子プロセスへの非継承を十分に実証していない。隔離環境で親に合成値を設定し、子に渡らないことを確認する検証が必要。
- 報告（未検証）: CLIの54行はテスト名と異なり、不正入力がエラー出力へ反響しないことを検査していない。
- 報告（未検証）: package.json:15 と package.json:16 はUnitとIntegrationを分け、.github/workflows/ci.yml:87 はIntegrationを実行する。テストは実行していない。

## Follow-up

- なし
