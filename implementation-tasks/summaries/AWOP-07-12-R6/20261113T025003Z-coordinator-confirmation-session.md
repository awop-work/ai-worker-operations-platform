# 再接続中の確認応答

- Runnerのpost-Revert確認送信で、応答待ち中にSessionが切り替わった場合、旧Sessionの拒否を確定せず、次のSessionで再送できるようにした。受領済みの応答は従来どおり記録する。
- 検証: 修正前の回帰テストで問題を再現し、修正後に対象のHTTP・Remote Cancel loopテスト101件、Runnerの製品・テスト型検査、`git diff --check`が成功した。
- 実Git・実DB・Nativeを含む横断検証は最終確認で実施する。Resultの通知消失後に旧attemptがstaleとなる既知の照合問題は別途未解決。
