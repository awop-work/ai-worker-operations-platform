# AWOP-09-21-C12-D1 実行Summary

- Worker: `coordinator`
- Attempt: 公証済みRunner 0.2.6での通知とStagingの既存初期解析
- Outcome: `completed`
- Execution Repository: `runner`、`control-plane`、`spec`
- Updated At: 2026-12-07T14:59:00Z

## 実行結果

公証済みRunner 0.2.6をこのMacへ導入した。登録内容と旧0.2.5を保持した。通常起動後の既存Codex確認で認証を確認し、Staging Control Plane `80a6048` が現在セッションの利用可否 `AVAILABLE` を保存した。事前に存在した `awop-demo` の初期解析予約が1件だけ割り当てられ、Runnerの安全停止結果がStagingに1件反映された。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md` を更新した。

## 検証

- [局所の通知検証](./20261207T144117Z-coordinator-rust-cli-availability.md)を使い、対象外の回帰試験は再実行しなかった。既存Developer IDで新しいAppとDMGを署名してAppleの公証を受け、両チケットと同梱Appを検証した。通常の更新入口で導入し、登録とFinder側のAppを照合した。
- Stagingを読み取り専用で集計した。開始前に利用可否Reportと解析割当が各0件で、処理中の他の依頼は0件だった。終了時は現行セッションのCodex `AVAILABLE` が1件、解析割当が1件、草案は0件だった。予約は消費され、割当は `REVOKED`、進捗は `FAILED`、理由は `ANALYSIS_FAILED`。ローカルの同じ操作記録には `SAFE_STOPPED` と `NOTIFIED` が残った。
- 対象コミットは、既存の固定Demo試験と同じ `504a6944` と確認した。[固定Demoの検証](../AWOP-09-19-C26/20261207T075442Z-coordinator-supervised-analysis-http-and-release-inputs.md)に未解決呼び出し19件がある。旧TypeScriptと現行Rustは、未解決呼び出しがある場合に意味提案を中止する。実機ログは共通の失敗理由まで返した。起動中のCodexを観測できず、Runner停止は実施していない。

## Follow-up

- R7の実行中停止と再接続には、意味提案の条件を満たす検証対象が必要。同じ固定Demoで同じ操作を再実行する予定はない。R1の有効なFinalizer記録と、一般Taskの実機受入条件は引き続き残る。
