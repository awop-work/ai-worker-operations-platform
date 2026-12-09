# review-g2-r1-installed-finalizer-recovery 実行Summary

- Task: review-g2-r1-installed-finalizer-recovery
- Worker: slot-1
- Attempt: 088be9c8-672d-439e-b253-b8ab4c7aa11d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T04:03:52.647Z

## 実行結果

指定された2つのコミットを確認できなかったため、G2残件R1の判定には至っていない。以下はコミットとの一致を確認できていない現在の作業ツリーから得た参考情報である。

## 変更Path

- なし

## 検証

- git rev-parse --verify db5df688b71370b79deef1c834af26be679c82a8^{commit}: サンドボックス内でGitの起動時キャッシュを作成できず、コミットを確認できなかった。サンドボックス外での実行要求も承認処理で拒否された。
- 指定されたソース範囲の読み取り: 現在の作業ツリーを部分的に確認した。固定コミットとの一致は未確認。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測事実：現在の crates/awop-runner/src/main.rs:637 と crates/awop-runner/src/runtime.rs:683 では、service引数からtest-only VM境界を構成し、installed起動時のhost準備に渡す。host準備が失敗または不在なら serve_inner に TaskHost なしを渡す。
- 報告（未検証）: 観測事実：現在の crates/awop-runner/src/runtime.rs:1408 では、接続済みかつTaskHostがある場合にcommand laneとSessionReceiptを構成する。同ファイル:306の復旧待ち処理はそのSessionReceipt内にあり、停止済みで状態がWAITINGまたはREVIEWの場合に finalizer観測を試みる。
- 報告（未検証）: 観測事実：現在の crates/awop-runner/src/runtime/recovery_session.rs:201 の観測処理は、候補とbindingの一致を確認し、旧operationを観測した後に確認結果を送る構造である。この部分の存在だけでは通常起動から到達できるとは証明できない。
- 報告（未検証）: 観測事実：現在の crates/awop-runner/src/runtime/lease_checkpoint.rs:565 のテストは、停止済みfinalizerのcheckpoint作成とjournalを変更しないことを検査する。同 runtime/recovery_session.rs:343 のテストは復旧receiptが別割当を拒否することを検査する。いずれも署名済み配布の通常起動からの到達を単独では証明しない。
- 報告（未検証）: 未解決：旧TypeScript 84ab9b8の通常起動が実際に行う観測と注入fixtureの挙動、および固定Rustソースにおける通常起動のTaskHost有無は、対象コミットを確認できていないため判定できない。

## Follow-up

- Gitの読み取り専用コマンドを実行できる環境、または指定2コミットの対象ファイルを提示してほしい。固定ソースの照合と旧版の通常起動経路を確認したうえで、R1を判定する必要がある。
