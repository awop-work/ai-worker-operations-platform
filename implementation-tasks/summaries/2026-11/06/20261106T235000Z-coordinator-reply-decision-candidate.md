# 返信復旧の判定整理

- Worker: Coordinator
- Outcome: partial（隔離候補、実Repositoryには未反映）
- Execution Repository: control-plane
- Updated At: 2026-11-06T23:50:00Z

返信復旧の所有者、権限、世代、保存済みメッセージとCommandの照合を、評価順を維持しながら整理する候補を作成した。既存のエラー分類とDB操作は変更していない。

## 検証

- 候補の型検査と対象Lintは成功した。
- 読み取り時の状態・失効・識別子不一致など16ケースで、変更前後の結果、エラー分類、DB呼出順、プロパティ読取順が一致した。合成Fixtureであり、DB transactionの検証ではない。
- 専用ローカルDBと一時スキーマで既存の会話統合テスト150件が成功し、失敗・skipはなかった。固定リビジョンのRunnerとProtocolをローカルでコンパイルしたものを使用した。正式なNative BuildやHosted CIの結果ではない。
- 最初の実行ではテスト用Runnerの指定がなく9件失敗した。変更前も同じ9件が失敗することを確認し、指定したRunnerを用意した再実行では全件成功した。

## Follow-up

- 候補は実Repositoryへ反映していない。正式受入と最終横断検証も未了。
