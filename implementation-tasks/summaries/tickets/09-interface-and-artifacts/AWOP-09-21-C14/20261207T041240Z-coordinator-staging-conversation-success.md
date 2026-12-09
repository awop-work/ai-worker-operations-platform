# AWOP-09-21-C14 実行Summary

- Worker: `coordinator`
- Attempt: Rust Runner 0.2.4とStagingの会話往復
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T04:19:37Z

## 実行結果

StagingのRust Control Plane `80a6048` と、署名・公証済みRust Runner 0.2.4の通常起動で、ユーザーが承認した `awop-demo` のCLI会話依頼を1件実行した。Runnerが依頼を1件受領し、Codexが応答し、VPSが同じ結果IDを持つ `SUCCEEDED` を1件適用した。

## 変更Path

- 製品ソースの変更なし。Stagingには今回の依頼と結果が各1件追加された。

## 検証

- 0.2.4は既存登録と同じRunner IDを引き継いだ。LaunchAgentと同じ検索先でCodexは `READY`、`AUTHENTICATED`。ローカルCLIは接続中と会話受付を表示し、VPSでは準備通知1件と接続中Runner 1件を確認した。
- 同じ再送キーの新規依頼、命令、受領、Runnerと一致する適用済み結果をVPSで読み取った。各1件で、応答は空ではなく形式違反なし。CLI側の45秒の観測上限を過ぎた後、VPSで完了を確認した。依頼は再送していない。
- 入力はREADMEの要約を依頼した。ローカルにREADMEが存在する一方、仕様チャットのContext v3には確定済みMapとEvidenceがなく、READMEの本文も渡らなかった。Codexは要約できない旨を返した。

## Findings

- 会話を受領し、Codexの処理結果をVPSへ返して保存する実機経路は成立した。READMEの要約は成立していない。仕様チャットは認証済みMapのSnapshotを渡し、ソース本文を送らない要件と整合する。根拠は `requirements/03-request-contract.md` 86–90、Runnerの `conversation/host.rs` と `conversation/intake.rs`。
- 一般Taskの作成やLeaseは発生しなかった。今回の受入は会話の往復までで、G1全体の受入は別に判定する。

## Follow-up

- Runner PR #72は必須CI成功後に `d692e92` へマージした。一般Task固有の受入とG2のFinalizer復旧、旧実装撤去はそれぞれの受入条件に従う。
