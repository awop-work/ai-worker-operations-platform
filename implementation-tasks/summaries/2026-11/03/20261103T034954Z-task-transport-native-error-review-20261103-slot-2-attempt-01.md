# task-transport-native-error-review-20261103 実行Summary

- Task: task-transport-native-error-review-20261103
- Worker: slot-2
- Attempt: 87a85826-31ea-47b1-ad20-40c2f06a6314
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T03:49:54.833Z

## 実行結果

明示的な検証結果を入力境界で処理する移行を推奨する。Protocolの発行済みError判定は削除できるが、既存Routeの任意のcode値による例外分類と、依存validatorの例外分類は別途対処が必要。指定された読取範囲では全ConsumerとControl Planeの実テストを確認できない。

## 変更Path

- なし

## 検証

- 指定されたProtocol、Control Plane、要件および対象Ticketの読み取り: 実施。テスト、実装、外部接続、Hosted CIの確認は契約に従い実施していない。

## Findings

- 報告（未検証）: 観察: ProtocolのisTaskTransportContractErrorはWeakSetへの登録を確認する。指定範囲での実Consumerはclaimとmessagesの両Route、およびProtocolのclaim parser内部とtests/task-transport.test.ts、tests/error-api.types.tsである。一般の同文Errorはguardを通らない。根拠: awop-protocol/runner-api/task-transport.ts:184、:303、:636、awop-protocol/tests/task-transport.test.ts:24。
- 報告（未検証）: 観察: 両RouteはJSON読取→Protocol検証→依存取得→Bearer形式検証とverifyRequest→transport処理の順。したがって不正bodyと不正認証が重なる場合は400が先であり、正常bodyの認証失敗は401。claim成功は200、message成功は204、staleは409、message ingress拒否は409、その他は503。認証はcredential、owner、generation、sessionを確認し、その後transportがprincipalとのidentityを照合する。根拠: awop-control-plane/src/app/api/runner/v1/commands/claim/route.ts:39、awop-control-plane/src/app/api/runner/v1/messages/route.ts:40、awop-control-plane/src/control-server/runner-transport/runner-authentication.ts:585、awop-control-plane/src/control-server/runner-transport/task-transport.ts:1060。
- 報告（未検証）: 観察: Routeはguardとは別に全catch例外のcodeをReflect.getし、既知codeなら401/400/409に変換する。したがって依存が同じcodeを持つ偽装objectをthrowするとその応答になる。getterがthrowする場合は503に落ちる。Protocol guardの削除だけではこの既存の信頼境界上の問題は解決しない。根拠: 両RouteのstableErrorCodeとcatch、claim/route.ts:30、messages/route.ts:31。
- 報告（未検証）: 観察: transport層はclaim requestとingress parserの全例外をinvalidに、claim responseの全例外をunavailableに変換する。message受理ではidentity照合、payload digest検証を経て各ingressへ渡し、scoped messageでは現在sessionとProject、Repository、Task、Executionを確認する。要件は最新権限確認と失効Runnerの更新拒否を要求する。根拠: awop-control-plane/src/control-server/runner-transport/task-transport.ts:555、:1052、:1100、:1140、:2071、ai-worker-operations-platform/requirements/05-local-runner.md:137。
- 報告（未検証）: 観察: strictRecordはprototype、own keys、data descriptorを確認するが、descriptor確認後に元objectから通常のproperty読取を行う。Proxyは検査と読取で異なる値や例外を返せる。payloadは循環、非有限値、危険なfield、accessor等を検査するが元payloadを保持し、後のJSON.stringifyは再度そのobjectを走査する。getOwnPropertyDescriptor自体の例外はすべての位置で捕捉されていない。根拠: awop-protocol/runner-api/task-transport.ts:309、:415、:474、:737。
- 報告（未検証）: 観察: envelope内の広いcatchは共通validatorやpayload検査の例外を契約エラーに変換する一方、parseRunnerCliAvailabilityReportはその外で呼ばれるため、失敗が必ず発行済みエラーになるとは確認できない。現行の400応答を全不正入力について既に保証しているとは言えない。根拠: awop-protocol/runner-api/task-transport.ts:486、:628。
- 報告（未検証）: 提案: Protocolにclaim requestとingress用の明示的な検証結果、例えば{ok:true,value}／{ok:false}を設ける。各検証条件から直接失敗を返し、throwing parse/serialize APIは失敗時に直接native Errorを投げる薄いwrapperとする。発行registry、factory、例外message・任意code照合は使わない。既存のwire field、version、kind、禁止field、identityおよびround tripを維持する。共通validatorのthrowを扱う箇所は、検証済みのprimitiveや安全に複写したデータへの限定呼出として明確に隔離し、予期しない依存例外を不正入力と一括分類しない。
- 報告（未検証）: 提案: recordとpayloadをdata descriptorから一度だけ安全なデータへ複写して検証・返却・serializeし、accessorを実行しない。Proxyのtrap例外や不整合は入力検査に限定して安全に拒否し、検査後の元objectへの再読取を避ける。シリアライズの失敗はnative Errorとし、未検証データをwireへ出さない。
- 報告（未検証）: 提案: 両RouteはJSON読取失敗と明示的な検証失敗だけを局所的に400にし、その後に現行順序で認証・transport処理を行う。既存の正当な401/409/503は、認証・transport境界で識別可能な明示結果などにより維持し、任意の依存例外や偽装codeは503へ閉じる。transport内のrequest／ingressは明示失敗をinvalid、内部claim responseの検証失敗をunavailableへ対応させ、identity、digest、session、認可の順序を変えない。
- 報告（未検証）: 提案する実装対象: awop-protocol/runner-api/task-transport.ts、公開entrypointおよび型検査対象、awop-protocol/tests/task-transport.test.ts、tests/error-api.types.ts、awop-control-plane/src/app/api/runner/v1/commands/claim/route.ts、src/app/api/runner/v1/messages/route.ts、src/control-server/runner-transport/task-transport.ts。必要なら認証・transportの正当な失敗を明示結果へ変換する所有境界も対象となる。
- 報告（未検証）: 提案する重点検証: Protocolの全kind・claim responseのwire round tripと既存拒否条件、accessor非実行、descriptor/get/ownKeys trapの例外や値変更、循環とJSON serialization、CLI availability不正値。両Routeは不正JSON／不正契約＋不正認証の優先順位、正当な401/409/503、正常200/204、依存の同文Error・偽装code・throwing getterが誤って400/401/409にならないことを確認する。transportでは入力と内部responseの分類、認証済みidentity不一致、digest不一致、認可前の副作用なしを確認する。

## Follow-up

- Control Planeの既存Routeテストは指定読取範囲外のため、対象テストの現状と追加先の確認が必要。C1 Ticketはtests/unit/awop-05-11-c1-task-transport.test.tsを挙げているが、その内容は未確認。
- Protocolの共通validator、CLI availability validator、公開entrypointおよびRunnerを含む他Consumerは指定読取範囲外。依存validatorの正確な失敗契約、公開API削除に伴う移行、固定依存とConsumer互換性を確認してから実装範囲とversionを確定する。
- 既存の任意codeによる応答も厳密に保存すると偽装例外の分類が残る。正当な認証・transport失敗の応答は保存しつつ、偽装例外を503にすることは現状からの意図的な挙動変更として扱う。
