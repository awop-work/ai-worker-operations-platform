# AWOP-09-09-R4: PR #94 自動Artifactの検査・送信snapshot固定

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 16.3、`requirements/05-local-runner.md` 8.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-R1、AWOP-09-09-R2、AWOP-09-09-R3、PR #94再レビュー指摘

## 目的

自動Artifact送信で、非同期Secret Scannerが検査したbody／metadataと、実Transportへ渡すbody／metadataを同一の不変snapshotへ固定し、検査後のcaller-owned mutable payloadが未検査のまま送信される経路をなくす。

## Write Scope

- `src/local-runner/transport-session.ts`：自動Artifact送信入口でbody／metadataを先に安全にsnapshot化し、そのsnapshotからScanner入力とwire frameを構築する最小変更だけを許可する
- `tests/integration/awop-09-09-secret-scanner-composition.test.ts`：Scanner barrier中のcaller mutationに対する実送信回帰を追加する
- `tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts`：snapshot、digest、失敗時の送信抑止を局所検証する（必要な場合だけ新規作成）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-R4/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`artifact-secret-redaction.ts`、`artifact-secret-send-retry.ts`、Scanner Queue、手動Preview経路、Schema／Migration、Ticket状態、要件本文は変更しない。既存の共有Envelope契約を変更する場合は本Scopeへ戻してCoordinatorの確認を受ける。Raw SecretをLog、Error、Test出力へ追加しない。

## Coordinator開始ゲート

- R1〜R3の完了とPR #94の新しいHigh指摘を確認済みである
- R3の同一Artifact直列化Scopeと重複しない
- R2のComposition Adapterを迂回せず、自動Artifactの実Transport callbackだけをsnapshotへ結び付ける

## 対象

- [x] 自動Artifactのbodyとmetadataを、非同期Scanner開始前に安全にsnapshot化する
- [x] Scannerへ渡す入力とTransportへ渡すwire frameが同一snapshotのbody／metadataを使用する
- [x] snapshot作成またはdigest整合性を確認できない場合はfail-closedでTransportを呼ばない
- [x] callerが送信開始後に元のUint8Arrayまたはmetadataを変更しても、channelは変更後bytes／metadataを観測しない

## 対象外

- PEM pattern、伏字／再検査、Queue concurrency、同一ArtifactのMutex／Fence
- 手動Previewのdigest-bound receipt契約
- Artifact Repository、Control Server、Schema／Migration、Repository全体のScan

## 受け入れ条件

- [x] ScannerがBarrierで停止している間に元入力のbodyを変更しても、成功送信は変更前snapshotだけを送るか、変更を検出して送信を拒否する
- [x] 同じ回帰をmetadata変更でも確認し、検査済みmetadataとwire metadataが一致する
- [x] Transport wire payloadのpayloadDigestが送信body／metadata snapshotに対応し、検査されていない差し替えを許さない
- [x] DETECTED、FAILED、Queue failure、snapshot／digest不整合ではchannel callが0回で、Error／結果にRaw Secretを含めない

## 検証

- [x] 自動Artifact実送信入口のScanner barrier mutation Integration Test（body／metadata）
- [x] snapshot／digest整合性とfail-closedのUnit Test
- [x] 対象Runner Typecheck、対象Lint、`git diff --check`

## 実装メモ

方式はWorkerが最小の安全なものを選ぶ。候補は、元payloadを送信入口でdeep snapshotし、そのsnapshotからScanner inputとwire envelopeを構築する方法、またはC2が発行した検証済みsendableからwire payloadを構築する方法である。後者を採る場合も、wire payloadのdigestが同じbytes／metadataに対応することを明示的に検証する。snapshotはScannerの非同期処理開始前に作成し、caller-owned参照をTransport callbackへ渡さない。
