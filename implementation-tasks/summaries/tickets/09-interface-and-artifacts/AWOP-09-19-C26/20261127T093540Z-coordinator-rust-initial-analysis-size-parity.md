# AWOP-09-19-C26 Control Plane の初期解析結果のサイズ境界

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T09:35:40Z

## 実行結果

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` と、SHA-256 が `6a710dc80c8f6ca1a8439feaf432112aaa244e57e0412fa475983cd96e29bde6` の Rust 配布候補を、同じ初期解析データで比較した。サイズが 2 MiB を超える契約内の結果は、Rust の HTTP 入口で認証・保存処理に進む前に 400 となる。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md) [前回の配布候補確認](../../10-deployment-and-quality/AWOP-10-02-C0/20261127T092236Z-coordinator-control-plane-local-complete.md)

## 変更Path

なし。

## 検証

既存の初期解析 Draft fixture に合成 CodeGraphSnapshot を入れ、2,627 バイトと 3,099,919 バイトの本文を作成した。旧版の HTTP Handler にテスト用の認証・保存先を接続し、両サイズが既存の Draft 検証を通り 204 となることを確認した。認証失敗時は両サイズが 401。Rust 配布候補は隔離 PostgreSQL に migration 79 件を適用して起動し、同じ本文と無効な合成認証で、小さい方が 401、大きい方が 400 となった。

## Findings

旧版は `src/app/api/runner/v1/initial-analysis/messages/route.ts` で JSON を読み込む。Rust は `crates/awop-control-plane/src/runner_initial_analysis_messages.rs` の `Bytes` に Axum 既定の 2 MiB 制限が適用され、読み込み拒否を 400 に変換する。97 API の登録確認では、この入力範囲の差は検出されなかった。

## Follow-up

初期解析の有効な大きい結果の受け入れを修正し、発行済み Binding に対応した保存まで隔離 DB で検証する。今回、実 Runner や VPS への接続は行っていない。
