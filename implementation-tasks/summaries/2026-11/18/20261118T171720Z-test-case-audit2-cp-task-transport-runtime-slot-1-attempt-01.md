# test-case-audit2-cp-task-transport-runtime 実行Summary

- Task: test-case-audit2-cp-task-transport-runtime
- Worker: slot-1
- Attempt: 97d24114-da25-4880-b6f0-e12a178f32fe
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:17:20.891Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定29宣言を照合。26件は残す、1件は削除可、2件は到達条件の根拠が不足して未判定。判定はテスト本体・近接ケース・製品経路の静的調査に基づき、テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: HEADが指定コミットと一致。
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|241|残す|OutboxやResult認可で例外が発生すると、既知コードの保持と未知例外の安全な分類が必要。失敗すると誤ったHTTP分類や内部情報露出につながる。オブジェクト同一性だけでなく本番認可の診断境界も検証している|src/control-server/runner-transport/task-transport.ts:1123,1214,3479
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|289|残す|旧SessionのclaimがOutbox読取より先に拒否されなければ旧Runnerに作業が渡り得る。318はRunner IDと世代の不一致でありSession不一致を試していない|src/control-server/runner-transport/task-transport.ts:1112; tests/unit/awop-05-11-c1-task-transport.test.ts:318; spec/requirements/12-acceptance-scenarios.md:227
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|318|残す|Runner IDまたは復元世代がprincipalと異なるclaimをOutbox操作前に拒否する。チェック欠落時は別Runnerや復元前の操作へ作業を渡し得る|src/control-server/runner-transport/task-transport.ts:1071,1112; spec/requirements/10-deployment-and-quality.md:124
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|334|残す|正常claimで認証済みRunner、Session、世代、現在時刻をOutboxへ渡す。誤った選択条件では別Sessionの作業や期限処理が不正になる。365は戻りレコードの変換を主に検査する|src/control-server/runner-transport/task-transport.ts:1124; tests/unit/awop-05-11-c1-task-transport.test.ts:365
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|365|残す|永続Outboxの識別子とpayloadをRunner向けcommand envelopeへ変換する。取り違えると別TaskやExecutionへの実行・結果紐付けが壊れる|src/control-server/runner-transport/task-transport.ts:904,1029
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|440|残す|JSONB復元後のキー順が生成時と異なっても正しいcommandを受け取れる必要がある。順序依存のdigest検証では正常な永続commandが配送不能になる。365は順序を変えない|src/control-server/runner-transport/task-transport.ts:963; tests/unit/awop-05-11-c1-task-transport.test.ts:365,447
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|506|残す|実行可能なcommand形状でない永続payloadを拒否する。検証が緩むとRunnerに不正な実行指示が渡る。365は正常形状を検査する|src/control-server/runner-transport/task-transport.ts:963; tests/unit/awop-05-11-c1-task-transport.test.ts:365
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|562|残す|Outbox recordの各識別子が欠損・不正な場合に配送を拒否する。識別子検証が欠けるとcommandとTask等の対応を保証できない。getterの読取順は実装詳細だが、各識別子の拒否結果は必要|src/control-server/runner-transport/task-transport.ts:900,927,1038
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|589|残す|未対応task kindと範囲外または不一致の復元世代を拒否する。検証漏れでは不正commandや旧世代commandが送られ得る。読取順のassertion自体は実装詳細|src/control-server/runner-transport/task-transport.ts:936,963; spec/requirements/10-deployment-and-quality.md:124
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|619|削除可|Outboxが空のときEMPTYが返らなければRunnerのpollingが失敗するが、再起動後の実際のPrisma transportで同じEMPTY応答を検証する近接integration testが代替する。削除はそのintegration testを必須環境で維持することが前提|src/control-server/runner-transport/task-transport.ts:1137; tests/integration/awop-05-11-c1-task-transport.test.ts:1083
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|638|残す|Runnerのresult、event、artifact、Git報告、heartbeatを対応する受信境界へ振り分ける。取り違えやdispatch漏れでは結果や状態が反映されない|src/control-server/runner-transport/task-transport.ts:1191; spec/requirements/09-interface-and-artifacts.md:113
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|663|残す|失効Credentialまたは終了Sessionからheartbeatが届いたとき更新しない。検証漏れでは無効なRunnerが生存中に見える。読取順は本質ではなく、各失効条件と更新なしが必要|src/control-server/runner-transport/task-transport.ts:1969,3327; spec/requirements/05-local-runner.md:48
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|697|残す|未対応のexecution eventを永続化境界へ渡さず拒否する。受理されると未対応状態を正規イベントとして扱い得る|src/control-server/runner-transport/task-transport.ts:1181,1266
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|746|残す|不正JSONまたは不完全bodyを両routeで認証前に400へ分類する。誤分類ではRunnerが不正入力を一時障害と誤認し、認証処理にも不要に進む|src/app/api/runner/v1/commands/claim/route.ts:28; src/app/api/runner/v1/messages/route.ts:34
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|774|未判定|CLI availability入力でvalidatorが例外を投げ503となることを検査しているが、提示された範囲からその例外が実運用で発生する条件と503を契約として維持すべき根拠を確認できなかった。固定protocol実装のvalidatorと契約上の失敗分類の証拠が必要|tests/unit/awop-05-11-c1-task-transport.test.ts:774; src/app/api/runner/v1/messages/route.ts:42,63
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|787|残す|不正形式のBearer credentialを両routeで401とし認証serviceに渡さない。credential境界の退行は不正要求の扱いや認証負荷に影響する。958は形式が正しいcredentialに対するnull認証結果で別条件|src/app/api/runner/v1/commands/claim/route.ts:48; src/app/api/runner/v1/messages/route.ts:47; tests/unit/awop-05-11-c1-task-transport.test.ts:958
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|806|残す|Finalizer protocolが利用不能なときclaimとdeliveryが固定503を返す。別の応答になるとRunnerがprotocol障害を入力誤りと誤認する|src/app/api/runner/v1/finalizer/claim/route.ts:87; src/app/api/runner/v1/finalizer/delivery/route.ts:87
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|832|未判定|認証失敗codeとprotocol利用不能messageを同時に持つ例外の優先順位を検査するが、その合成例外が実際の依存先から発生し得る証拠が不足する。認証例外の生成経路と複合状態の契約確認が必要|tests/unit/awop-05-11-c1-task-transport.test.ts:832; src/app/api/runner/v1/finalizer/claim/route.ts:87
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|847|残す|認証済みFinalizerのqueue claimまたはdeliveryが失敗した際、内部例外ではなく固定されたqueue codeと503を返す。routeごとに失敗経路がある|src/app/api/runner/v1/finalizer/claim/route.ts:85; src/app/api/runner/v1/finalizer/delivery/route.ts:85
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|883|残す|messages認証で既知の失敗codeは401、未知例外は安全な503となる。分類が壊れると無効credentialや一時障害の扱いが変わる。914は別route|src/app/api/runner/v1/messages/route.ts:54,63; tests/unit/awop-05-11-c1-task-transport.test.ts:914
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|914|残す|claimで認証失敗、古いSession、未知例外を401、409、503に区別する。Runnerの認証・再接続・再試行判断に影響する。messages側の1026ではclaimの分類を検査しない|src/app/api/runner/v1/commands/claim/route.ts:61; tests/unit/awop-05-11-c1-task-transport.test.ts:1026
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|958|残す|認証serviceがnullを返した要求を両routeで401にしtransportへ渡さない。欠落すると未認証要求が配送・受信処理へ進み得る|src/app/api/runner/v1/commands/claim/route.ts:53; src/app/api/runner/v1/messages/route.ts:54
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|973|残す|認証成功時にcredentialと識別子を検証し、principalと入力を各transportへ渡して200または204を返す。配線を誤ると有効Runnerのpollingやheartbeatが成立しない|src/app/api/runner/v1/commands/claim/route.ts:53; src/app/api/runner/v1/messages/route.ts:54
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|1012|残す|結果messageがHTTP validatorを通過しprincipal付きでtransportに届く。973のmessageはheartbeatなのでresult固有のenvelopeや識別子の受理を代替しない|src/app/api/runner/v1/messages/route.ts:42,61; tests/unit/awop-05-11-c1-task-transport.test.ts:973
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|1026|残す|messages transportの入力不正、Session失効、ingress拒否、未知例外を400、409、503へ区別する。誤分類はRunnerの再送や障害判断に影響する|src/app/api/runner/v1/messages/route.ts:63; tests/unit/awop-05-11-c1-task-transport.test.ts:914
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|1069|残す|結果保存時にOutboxをACKし、同一結果再送では重複を増やさず欠落ACKを修復し、不一致は更新しない。欠陥は再送の継続や誤った結果確定につながる。1317の統合結果ケースはこの修復条件を代替しない|src/control-server/persistence/command-outbox/command-result-repository.ts:332,382; tests/unit/awop-05-11-c1-task-transport.test.ts:1198,1212,1222
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|1249|残す|Review統合commandのSnapshotをJSONB順序変更後も維持し、改変や不正なcommandとの組合せを拒否する。440は通常commandでSnapshot固有の検証を代替しない|src/control-server/runner-transport/task-transport.ts:963; tests/unit/awop-05-11-c1-task-transport.test.ts:1264,1269
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|1280|残す|Web自己受領から選択済みCLIを固定commandへ変換し、所有者・binding・操作ID・digestの改変を拒否する。失敗すると別bindingや任意commandを配送し得る|src/control-server/runner-transport/task-transport.ts:968,982,3577; spec/requirements/09-interface-and-artifacts.md:154
- 静的照合: CASE|tests/unit/awop-05-11-c1-task-transport.test.ts|1317|残す|統合Resultの認可失効、evidence・結果・安全処理の保存失敗、commit失敗、重複・衝突時に一貫性を保つ。途中保存が残ると誤った統合証拠や結果が確定し得る。これは模擬transactionによる検証であり実DBのrollbackを証明しない|src/control-server/runner-transport/task-transport.ts:2818,2884,3479; tests/unit/awop-05-11-c1-task-transport.test.ts:1464,1484,1493,1500; spec/requirements/13-decisions.md:145

## Findings

- 報告（未検証）: 観測: 619のEMPTY応答は同じPrisma transportを使う再起動後のintegration testでも検査されている。削除可の結論は、そのDB integration testが実行条件付きでskipされず維持されることに依存する。
- 報告（未検証）: 観測: 562、589、663にはプロパティ読取順の検査が含まれる。削除可否は順序自体ではなく、不正な識別子・世代・認証状態を拒否して副作用を起こさない検査に基づく。
- 報告（未検証）: 未解決: 774と832は実際に発生し得る例外条件と分類契約を確認できず、削除可否を確定していない。
- 報告（未検証）: 実行検証は行っていない。実DB、実App、外部サービスへの接続やファイル変更は行っていない。

## Follow-up

- 774について、固定protocolのCLI availability validatorが例外を投げる実運用条件と、その場合に503を維持する契約根拠を確認する。
- 832について、認証失敗codeとprotocol利用不能messageを同時に持つ例外が生成される経路、または優先順位の契約根拠を確認する。
