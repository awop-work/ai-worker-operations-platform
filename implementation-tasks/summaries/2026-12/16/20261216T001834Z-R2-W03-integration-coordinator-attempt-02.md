# R2-W03の追加確認

- Worker: `coordinator`
- Attempt: 手動確認 02
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-16T00:18:34Z

## 実行結果

[結合確認](../15/20261215T170533Z-R2-W03-integration-coordinator-attempt-01.md)後に発生したMac向けの試験失敗を調べ、[Runner #83](https://github.com/awop-work/awop-runner/pull/83)に修正を反映した。サーバーの通知試験を分離した[Control Plane #203](https://github.com/awop-work/awop-control-plane/pull/203)は、修正後のCIが成功した。

## 変更Path

- Runner `064b220` の `crates/awop-runner/src/workflow/isolated.rs`
- [実行順](../../../EXECUTION_ORDER.md)と[第2フェーズの一覧](../../../PHASE_2.md)

## 検証

- [調査の試験4件](../15/20261215T172348Z-R2-W03-PR83-investigation-slot-1-attempt-01.md)で両CLIの模擬調査と結果の返却、応答の不一致、隔離できない場合の拒否を確認した。
- このMacで `cargo test --locked --offline -p awop-runner --lib investigation_sandbox -- --nocapture --test-threads=1` を実行して1件成功。隔離を適用した状態で起動でき、合成ファイルの読み取りと追記はそれぞれ失敗し、標準入力は返った。
- 実行単位164件を照合した。通常作業150件で509人日、実機検証14件で21人日。R2-W03の27件を含む79件が完了した。実機検証は14件とも残っている。

## Findings

Macの起動確認にはルートディレクトリ自身の読み取りが必要だった。配下の読み取りは許可していない。試験では別の実行ファイルに切り替わらないように、シェルを直接起動した。

## Follow-up

この確認には実際のAIや登録済み端末での通信を含めていない。実機検証と後続の結合範囲は実行順で追跡する。
