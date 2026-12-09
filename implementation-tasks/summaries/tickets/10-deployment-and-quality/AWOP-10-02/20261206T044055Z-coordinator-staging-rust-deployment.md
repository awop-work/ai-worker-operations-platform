# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-06T04:40:55Z

## 実行結果

`develop` に取り込んだRust Control Planeを、Macから既存SSHでStaging VPSへ配布した。配布IDは `control-plane-7712161c38fd-46721da375bd8e4c`。受付を止め、処理やLeaseなどの残りがないことを確認して切り替え、HTTPの起動確認後に受付を戻した。

Protocol PR #23、中央PR #264、Control Plane PR #177、Runner PR #70のマージ結果を確認した。Macの署名・公証済みRunner 0.2.2は、マージしたRunnerと同じ製品ソースを使っている。Stagingに接続し、ログイン済みCodexの会話経路が利用可能になった。

## 変更Path

- Control Plane PR #177 `7712161c38fddcaf1b32975502d95f97881ef38f`。
- Runner PR #70 `6db0c39a6bd9dbc8fdddd6554a54638316c638e6`。
- 中央PR #264 `4de47f096d3308fdaf5f2e0edaf6441dbb16f268`。

## 検証

- Control Plane CI `47595824693` の第2試行で、Rust実DB、Critical DB、Human Gateのゲートが成功。通常のRunner登録解除3件とFinalizerの並行再送を実行した。初回CIでは同一Finalizer要求の片方が503だった。同一コミットの隔離PostgreSQL試験とCIの再実行では両方成功。初回503の原因は確定していない。
- Runner CI `47597504403` の全ステップが成功。
- 隔離チェックアウトを使い、Linux amd64の配布アーカイブを2回作って同一性とSHA-256を確認した。既存SSHでStagingに転送し、配布前検査、Migration、サービス切替、ローカルとHTTPSの起動確認、受付再開を確認した。
- Stagingの `awop-demo` で、通常チャットから読み取り専用の依頼を1件登録した。会話は `RUNNER_PAUSED` で待機し、Task受領と実行は未確認。

## Findings

- Web画面で設定済みのRunnerの受付意思は有効。Rustの通常起動では試験用TaskHostがないため、受付状態の照合が開始されない。Runner接続と会話クライアントの準備は確認済み。
- `runner` の `crates/awop-runner/src/runtime.rs:699-733,1425-1499` と `src/runtime/remote-cancel-production-host.ts:1916-1938,2117-2126` の通常起動経路を照合中。

## Follow-up

- 旧版の受付状態の同期と実行制限を確認し、試験用ホストに依存する箇所を見直す。登録済みの依頼で受領・結果・再接続を確認した後、G2の撤去を判断する。
