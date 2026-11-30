# Runner・Webの直接的なエラー処理

## 対象と結果

- Runnerの入力、Checkpoint、LaunchAgent、Transportで、例外を送出するだけの関数を削除し、組み込みの`Error`を直接使用した。入力判定も順序を維持して整理した。既存テストには判定順と復旧失敗の3件を追加した。
- WebのDashboardとMap APIで、例外を送出するだけの中継を削除した。エラー分類、例外の同一性、Project範囲の検査は維持し、既存テストに2件を追加した。
- ユーザーが承認した直接反映の対象に限定した。既存差分と各変更案の照合後に反映し、反映後のファイルを再照合した。

## 検証

- Runner: 型検査、対象テスト163件とInitial Analysisの対象10件が成功し、対象スキップはなかった。`git diff --check`成功。
- Web: 型検査、変更箇所のLint、APIテスト40件、Browser API Clientの疑似通信36件が成功し、スキップはなかった。`git diff --check`成功。
- 検証中に対象ソース、テスト、使用したProtocolのビルドが変化していないことを確認した。

## 残作業

ユーザーの指定に従い、実DB、実Git、Native、Browser、最終ビルドは残るコード変更後にまとめて確認する。正式受入は未実施。Commit、Push、公開は行っていない。
