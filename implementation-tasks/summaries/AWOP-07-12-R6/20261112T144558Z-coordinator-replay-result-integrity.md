# Remote Cancel再送時の結果整合

- 保存済みResultの再送時にRemoteを再観測し、観測時刻以外の結果と識別情報が一致した場合、保存済みResult自体を返すようにした。異なるRemote状態やdispatch attemptでは結果を送らず、元の記録を未通知のまま保持する。
- 送信応答消失後に同一Resultを再送し、Remote操作を繰り返さず、送信成功後に元の記録だけを通知済みにすることを確認した。不一致時の未通知保持も検証した。
- 型検査2種類、関連Unit／Integration 17件、差分空白検査が成功した。
- 期限切れ後の未通知Resultの照会・再claimや、受理済みUNKNOWNからの回復は本修正では解決していない。実DB・実Gitの検証は最終段階に残る。Commit・Pushは行っていない。
