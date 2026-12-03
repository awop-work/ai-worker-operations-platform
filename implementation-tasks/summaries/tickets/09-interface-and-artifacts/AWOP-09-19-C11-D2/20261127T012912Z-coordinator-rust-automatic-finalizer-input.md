# AWOP-09-19-C11-D2 自動 Finalizer の後段入力検査

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T01:29:12Z

## 実行結果

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の `finalizer-settings-execution.ts` は、Push で Commit の参照、Draft PR で Push の参照だけをそれぞれ共通項目に加えて受け付ける。Rust の自動 Finalizer でも、後段の未定義フィールドを拒否するようにした。自動実行を開始する前に確認し、対象の入力には HTTP 503 と `FINALIZER_SETTINGS_EXECUTION_INPUT_INVALID` を返す。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`

## 検証

- 保存済みの Rust 依存を用い、変更した入力検査とレスポンス変換を取り出してコンパイルした。Snapshot 照合、正規の後段入力、未定義の Force Push・自動 Merge 指示、別段階の参照、公開エラーの 3 試験が通過した。
- `cargo fmt --all -- --check` と `git diff --check` が通過した。
- 固定依存 `rustls 0.23.46` のソースがローカルキャッシュになく、Cargo のオフライン全体ビルドと、この変更を含む DB／HTTP 経路の再試験は未実施。

## 残る範囲

- C8 は、現行スキーマの Evidence に参照解除時刻がなく、Human Gate と Decision にも添付への参照と解除履歴が揃わない。全有効参照の解消を確認してから自動削除へ接続する条件は残る。
- 既存の操作カタログでは 13 操作が部分対応。今回の確認は自動 Finalizer の後段入力に限る。
