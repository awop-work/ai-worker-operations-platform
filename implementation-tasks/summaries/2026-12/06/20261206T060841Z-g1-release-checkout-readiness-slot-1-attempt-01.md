# g1-release-checkout-readiness 実行Summary

- Task: g1-release-checkout-readiness
- Worker: slot-1
- Attempt: 52c715b2-8056-4d47-bda0-43fbc66e2160
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T06:08:41.309Z

## 実行結果

指定された3つのcheckoutは現行権限で読み取れ、HEADはいずれも指定値と一致した。ただしProtocolの対象schemaにはHEADとの差分がある。通常Sessionの受付通知について、旧TSとRust runtime.rsで確認できた範囲を比較したが、Rust側の送信内容は指定読取範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定された各checkoutで git rev-parse HEAD: Runner 6c62899、Control Plane 7712161、Protocol 9211f9b と一致。3か所とも読み取り可能。
- 指定された各現行ソースの git diff HEAD: Runner runtime.rsとControl Plane runner_availability_device.rsは差分なし。Protocol availability.schema.jsonにはRECONCILE_PREPARATIONの追加差分あり。
- git show 84ab9b8:src/runtime/runner-availability-sync.ts: 旧TSソースを読み取り可能。

## Findings

- 報告（未検証）: 観測: 旧TSの src/runtime/runner-availability-sync.ts（84ab9b8）は、各bindingについてCOMPLETE_SETUPの後に、sessionIdとrestoreGenerationを伴うRECONCILEを送信する。全応答がAVAILABLE／ENABLED／READYで、Session等が変わっていない場合に受付を許可する。
- 報告（未検証）: 観測: Rustの crates/awop-runner/src/runtime.rs:302 では、復旧待ちまたはclaim向け調整が未完了なら受付を閉じ、それ以外ではavailability.reconcile()後にcheck_task_receipt()を呼ぶ。具体的な通知actionや送信条件の実装はこのファイルに含まれず、指定範囲内では旧TSとの差を確定できない。
- 報告（未検証）: 観測: Control Planeの crates/awop-control-plane/src/runner_availability_device.rs:38 はCOMPLETE_SETUPとRECONCILEのみ受け付ける。RECONCILEでは接続中Session、現行generation、直近heartbeatを確認し、条件を満たせばAVAILABLEとする。一方、Protocolの schemas/runner/availability.schema.json:32 の作業ツリーにはRECONCILE_PREPARATIONが追加されており、現行Control Planeの受付内容と一致しない。
- 報告（未検証）: 未確認: 指定HEADが配布版0.2.2そのものであること、およびRustのavailability実装が通常Sessionで実際に送る通知内容は、指定された一次ソースだけでは確認できない。

## Follow-up

- Rust側の通常Session通知との差を確定するには、availability.reconcile()の実装を読取対象に追加する必要がある。
