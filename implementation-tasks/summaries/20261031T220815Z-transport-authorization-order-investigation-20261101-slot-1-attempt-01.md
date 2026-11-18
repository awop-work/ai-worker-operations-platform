# transport-authorization-order-investigation-20261101 実行Summary

- Task: transport-authorization-order-investigation-20261101
- Worker: slot-1
- Attempt: c941c8a0-5f42-4e3b-8ae1-4854f0c49beb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T22:08:15.365Z

## 実行結果

Event・Artifact・Git report の認可と永続化の間に、Repository Runner Binding の失効を挟める経路を確認した。これは HEAD 以前から存在する。Provider audit と Integration Evidence は Result より先に別トランザクションで保存されるが、正式要件から Result との原子性は判断できない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 指定された SHA-256 d7c046ed70ea977325df0e82c62d50098640b374169575dd2055da0ff4f606b8 と一致。
- git show HEAD:src/control-server/runner-transport/task-transport.ts; git diff HEAD -- src/control-server/runner-transport/task-transport.ts: 対象の認可・保存順序と Result 前の Evidence 保存は HEAD にも存在することを静的に確認。テスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: 【要対応・既存】Event、Artifact、Git report は、scope 認可を終了した後に別トランザクションで書き込む。根拠は control-plane/src/control-server/runner-transport/task-transport.ts:3350、:3356、:3366。最初の認可は Membership、Runner Binding、Repository Runner Binding、権限を確認する（同:2156、:2238、:2252）。要求は各 message の最新権限確認と失効済み更新の不反映であり（spec/requirements/05-local-runner.md:141、:143）、Ticket は状態変更前の失効 Credential 拒否を定める（spec/implementation-tasks/05-local-runner/tickets/AWOP-05-11-C1-control-plane-task-transport.md:43、:60）。
- 報告（未検証）: 具体的な実行順序は、正常 message の認可トランザクション完了後、Runner Owner が Repository Runner Binding の revoke をコミットし、その後 message の保存トランザクションが開始するというもの。revoke は Binding を REVOKED に更新して終了し、Task・Execution の変更を伴わない（control-plane/src/control-server/persistence/repository-runner-binding.ts:817、:839、:863）。Event は Task と Execution を再読するが Binding を確認せず、新規 executionEvent を作成する（task-transport.ts:2923、:2950、:3046）。通常の非 WAITING Event なら Task が進行中のままで、この再読は失効を検出しない。USER_DECISION_REQUIRED の通知経路には Project Runner Binding の追加確認があるが、Repository Runner Binding の確認ではない（同:3013）。
- 報告（未検証）: Artifact の標準暗号化 ingress は別トランザクションで repository.create と Audit を実行し（task-transport.ts:1596、:1622、:1645）、ストレージは Task／Execution の Project 対応と quota を検査して暗号化 body を volume.put し、metadata を作成する（control-plane/src/control-server/persistence/artifact-lifecycle/storage.ts:114、:151、:164）。Binding の再確認はない。失敗時の補償はあるが、正常コミットを失効後に取り消すものではない。差し替え可能な artifactIngress の独自実装については、この結論の対象外。
- 報告（未検証）: Git report は production の safety queue に別トランザクションで投入される（task-transport.ts:3098、:3101、:3134）。後段 consumer は同一性を検査して GIT_OPERATION Audit を追加するが、Binding を再確認しない（control-plane/src/control-server/task-assignment/queue/queue-repository.ts:486、:500、:530）。safety queue を使わない構成も Audit を別トランザクションで直接追加する（task-transport.ts:3137）。各保存を認可と同じ競合制御下に置き、失効との順序を保証する修正と、実 DB での並行検証を推奨する。
- 報告（未検証）: 上記は「受信時には有効だった message が、認可後・保存前に Binding を失効された」ケースの静的に構成可能な順序であり、失効後に初めて受信された message が初回認可を通るという主張ではない。Membership 削除には安全停止などの付随処理があるため、同じ順序で Membership 削除後にも各書き込みが成功するとまでは確認していない。Event の Serializable は、先行する別トランザクションの Binding 読み取りを保存トランザクションへ移すものではない。
- 報告（未検証）: 【観測・要件判断は未確定】Provider audit は workflow Result の処理前、および通常 Result の再認可前に capture される（task-transport.ts:2712、:2719、:2754、:2786）。capture は独立トランザクションで executionProviderAudit を作成する（control-plane/src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:292、:307、:325）。後続 Result の認可失敗やロールバック後も Audit は残り得る。一方、正式要件は実行に使った Provider／Adapter の記録を求める（spec/requirements/09-interface-and-artifacts.md:162、:242）が、Result との原子性までは明示していない。
- 報告（未検証）: Integration Evidence も Result の status 検査と再認可・保存より前に recordRunnerResult を呼び（task-transport.ts:2764、:2781、:2786）、独立した Serializable トランザクションで CONFIRMED Evidence を作成する（control-plane/src/control-server/persistence/integration-confirmation-evidence-repository.ts:579、:618）。この repository は Execution、Session、Project／Repository Runner Binding を再確認する（同:367、:412、:443、:460）が、確認済み Evidence のコミット後に Result が拒否・ロールバックされる余地は残る。spec/requirements/04-workflow.md:216、:226、:228 は照合結果の Evidence 記録と DONE 条件の再検査を求めるが、Result と同一コミットを要求するか、独立した記録を意図するかは特定できない。原子性の欠陥とは断定せず、正式な意図の確認が必要。

## Follow-up

- Provider audit と Integration Evidence が、拒否または未保存の Result から独立して残ることを許容するか、正式仕様の所有者に確認する。
- Repository Runner Binding の失効を初回認可と各保存の間に挟む実 DB 並行テストを、実装担当側で実施する。
