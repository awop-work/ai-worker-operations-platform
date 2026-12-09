# review-g1-cli-availability-integrated 実行Summary

- Task: review-g1-cli-availability-integrated
- Worker: slot-1
- Attempt: e63d3bb9-49c1-4c0c-92a3-c03b9a3541ca
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T14:34:39.088Z

## 実行結果

静的レビューで、確認結果の世代管理と通知の再送に関する欠陥を確認しました。配布済みControl Planeの実際のバージョンは、許可されたローカルソースだけでは確認できません。

## 変更Path

- なし

## 検証

- 対象差分、指定されたRunner・Control Planeのソース、およびTicket・要件の静的確認: 実施。依頼に従いテストの再実行、外部接続、DB操作はしていません。

## Findings

- 報告（未検証）: [P1] 確認結果がSessionや確認開始順に結び付いていません。crates/awop-runner/src/cli_adapters/availability.rs:23,122 はProviderごとのプロセス全体の値を完了順に上書きし、crates/awop-runner/src/runtime/cli_availability.rs:23 と crates/awop-runner/src/runtime.rs:1279 はその値を現在Sessionへ送ります。旧Sessionで始まった確認や、先に始まって後から終わった確認が、新しい確認結果を上書きし得ます。その結果、認証解除後でも古いREADYが現在SessionのAVAILABLEとして送られる場合があります。Control Plane側の crates/awop-control-plane/src/automatic_analysis.rs:113,139 は現在Sessionに紐付いたAVAILABLEを自動解析候補に使うため、古い認証状態で解析を選択する可能性があります。確認元のSession・世代と確認順を保持し、古くなった完了結果を採用しない方式を提案します。
- 報告（未検証）: [P2] 受理後の応答消失で同じ通知が重複保存されます。crates/awop-runner/src/runtime/cli_availability.rs:52 は応答成功時だけ送信済みとし、crates/awop-runner/src/transport/message.rs:1196 は再試行ごとに新しいoperation IDを作ります。受信側 crates/awop-control-plane/src/runner_task_liveness.rs:437 は同じdigestでも更新しversionを増やします。例えばDB commit後に204応答が失われると、次のtickで同一状態が再送・再保存されます。安定した送信IDを再利用し、受信側で重複を識別することを提案します。
- 報告（未検証）: [観測] crates/awop-runner/src/runtime/status.rs:249,579 は既存のアプリ確認を稼働中Runnerへ転送し、crates/awop-runner/src/cli_adapters/mod.rs:492 は既存会話時の確認を使います。通知用のreport生成自体はキャッシュ読み取りのみで、CLIを追加起動しません。公開payloadは固定の状態・理由だけに投影されます。
- 報告（未検証）: [観測] crates/awop-runner/src/transport/message.rs:1193 は現在Session、認可、device credential、送信中の停止を確認し、ローカル受信側ソースもSessionとcredentialを検証します。ただし、これは実際の配布環境が当該ソースと一致する証拠ではありません。

## Follow-up

- 配布済みControl Planeとの一致を判定するには、配布Revisionまたは対応するデプロイ証跡が必要です。
