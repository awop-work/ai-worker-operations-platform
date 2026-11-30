# rust-r7-runner-artifact-production-contract 実行Summary

- Task: rust-r7-runner-artifact-production-contract
- Worker: slot-2
- Attempt: e4fcd27c-b964-4c6b-92a4-73bde3ca8a83
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T12:52:09.068Z

## 実行結果

固定契約と主要な送信・保存経路を照合した。自動送信のRust production SendPortと、手動添付の公開されたproduction経路は確認できなかった。ただし、宣言された固定ツリー全体のexport・間接注入・wrapperの網羅監査を完了していないため、外部ユーザーフローの不存在は確定していない。

## 変更Path

- なし

## 検証

- 指定されたローカルソースへの読み取りと参照検索: 主要経路を確認。実装、テスト、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測 — 応答の対応付けは実際のHTTP POST呼出しに属する。Runnerの src/transport/task-transport-http.ts:1114 で正規化したmessageをPOSTし、その呼出しの結果をchannelへ返す。同:1049では送信開始後の通信失敗をunknownとする。Protocol openapi/runner-task.yaml:73、およびControl Plane src/app/api/runner/v1/messages/route.ts:34,61 は、受理後の応答をbodyのない204と定義・実装している。応答にはdigestや独立したreceiptは含まれない。
- 報告（未検証）: 観測 — Protocol schemas/runner/transport.schema.json:276 はversion 1、sessionId、repositoryId、operationId、payloadDigest、restoreGeneration、projectId、taskId、executionId、runnerId、artifactIdを要求する。Control Plane src/control-server/runner-transport/task-transport.ts:1151 はprincipalとmessageを照合しpayload digestを再計算してからartifact ingressへ渡す。同:1402 は自動送信にbody/contentの一方、PASSED、application/json、JSON objectのbodyを要求し、添付種別とconfirmation関連フィールドを拒否する。同:1653,3503 は認可とstorage設定後に保存・auditを行い、内部で同一identityの再到着を照合する。
- 報告（未検証）: 観測 — 旧Runner src/runtime/remote-cancel-production-host.ts:818 はscanner compositionをtransport sessionへ注入する。src/transport/transport-session.ts:738 はimmutable snapshot、認可、digest検査、scanを経て送信し、unknown deliveryを成功扱いしない。指定されたRunner production source・native内の参照検索では、このsendArtifactを呼ぶproduction producerは見つからず、直接呼出しは検査したtestに存在した。間接wrapperを含む不存在の確定は未完了。
- 報告（未検証）: 観測 — 旧Runner src/artifacts/artifact-preview-share.ts:913 はローカルpreviewと明示confirm/shareを提供する。Control Plane src/control-server/artifact/artifact-share-ingress.ts:1166 は別の共有ingressを提供するが、検索したControl Plane API・transport・instrumentation内にそのfactoryの呼出しは見つからなかった。Webの検索ではArtifact表示を確認したが、選択・preview・confirm・shareの一連のユーザーフローの網羅的不存在は未確定。
- 報告（未検証）: 観測 — 元のC1 ticketはpreview/shareの境界実装を対象とし、UI、Runner Transport、production composition rootを対象外としている。R2 ticketは手動・自動入口のscan compositionを要求した。requirements/09-interface-and-artifacts.md:200 は構造化Artifactの自動送信と、選択済み添付の明示共有、送信直前scanを区別する。ticketの完了記録だけでは現在のproduction callerやUIの存在を証明できない。
- 報告（未検証）: 観測 — Runner crates/awop-runner/src/runtime/installed_artifact.rs:15 はCurrentShareを外部注入し、同:37,76 はsession、registration、lease、承認を送信・観測の前後に確認する。同:108 はscanner、quarantine、in-memory ReceiptHistoryを所有する。crates/awop-runner/src/artifacts/send.rs:94,149 はSendPortとdigest一致のacknowledgment／observationを要求するが、調査したRust artifact・transport範囲ではproduction実装を確認できず、fake実装がある。メモリ内履歴は再起動をまたぐ証拠ではない。
- 報告（未検証）: 提案 — 既存の自動artifact message契約に限り、Rust transport側に最小のSendPort adapterを設け、送信前の現行session・scope・leaseと正確なpayloadを検証する。対応するPOSTの空204をその呼出しの受理として扱う場合は、送信したidentityとdigestへのローカルな対応付けとして実装し、サーバーがdigestを返したと見せない。送信開始後の通知喪失や送信中の権限失効はUnknownのままとし、確認可能な既存手段がなければ再送・Sent判定を推測しない。
- 報告（未検証）: 提案 — 手動添付は現在の自動ingressに流さず、既存のpreview、明示確認、scanner、共有ingressの契約を保つ。production UI、確認の権威、transport wrapperが確認できるまでCurrentShareへ新しいローカル同意源を作らない。自動送信の権限を手動添付の同意と混同しない。
- 報告（未検証）: 提案 — 最小のoffline fixtureでProtocol v1のmessageとControl Planeの自動payload形状を照合し、対応POSTの空204、stale session・generation・lease、digest不一致、scan失敗、送信開始前のnot-sent、開始後のunknown、再観測不能時の再送禁止を検証する。CPが文字列bodyを受け入れる点とRust send.rs:117のpayload bindingを同じfixtureで照合し、payload形式を変更して互換性を偽装しない。

## Follow-up

- 宣言された固定ツリーについて、export、別名、動的注入、native wrapperおよびWeb操作の参照を網羅して、production producerと手動共有ユーザーフローの有無を確定する。
- Control Planeのproduction compositionでartifactStorageが実際に注入される経路と、unknown deliveryを既存契約で観測できる公開手段の有無を、許可された範囲内で確定する。
