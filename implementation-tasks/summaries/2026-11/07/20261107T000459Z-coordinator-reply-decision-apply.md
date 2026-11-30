# 返信復旧の判定整理の反映

- Worker: Coordinator
- Outcome: partial（直接反映、正式受入前）
- Execution Repository: control-plane
- Updated At: 2026-11-07T00:04:59Z

承認された差分を反映し、返信復旧の所有者・権限・世代・メッセージ照合を整理した。条件の評価順、失敗分類、DBロックと再送の順序は維持した。

## 変更Path

- `src/control-server/request/conversation-reply-recovery.ts`

## 検証

- 実ファイルは検証済み候補と一致し、対象Lintと差分チェックは成功した。隔離コピーの製品ソース全体も実Repositoryと一致した。
- 候補の型検査、変更前後の24ケースの結果・読取順・ロック呼出順の比較、および専用DBと固定Runnerを使う既存統合テスト150件は成功し、skipはなかった。
- 読み取り専用レビューでは具体的な要件違反は見つからなかった。レビュー報告と実装の正式受入は未了。

## Follow-up

- 最終Snapshotの横断検証と残るリファクタリングを続ける。
