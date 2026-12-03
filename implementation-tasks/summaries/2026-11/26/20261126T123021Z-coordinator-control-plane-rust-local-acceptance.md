# Control Plane Rust の受領・再送・Linux 配布

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T12:30:21Z

## 実行結果

[直前の C1〜C10 検証](20261126T114054Z-coordinator-control-plane-rust-service-and-parity.md) に続き、旧版との比較で確認した差を Control Plane の作業ツリーへ反映した。

- C3。既存の初期計画が承認結果と一致する場合は同じ計画を使い、異なる Task や依存関係を拒否した。[承認結果の再送](../../tickets/09-interface-and-artifacts/AWOP-09-21-C2/20261126T122322Z-coordinator-rust-approved-plan-replay.md)
- C4。Web の自己受領と Runner CLI の受領に、設定済みの Project 上限とサービス全体の上限を接続した。[受領の上限判定](../../tickets/06-task-assignment/AWOP-06-09-R1/20261126T122503Z-coordinator-rust-receipt-admission.md)
- C5。仕様競合の Gate を Member へ引き継げると仮定していた既存試験を修正し、Member への移管拒否と Project Admin への移管を確認した。判断できるのは現在の承認者である。
- C6。初回配送と一致する再送から保留操作を継続し、内容が完全一致する場合に旧形式チェックサムを補正する。[Finalizer 結果配送](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261126T122322Z-coordinator-rust-finalizer-result-replay.md)
- C9。`awop-db plan-local` と `apply-planned-local` を追加した。適用直前に旧 Prisma と同じ排他下で未適用の範囲を比較し、変更を検出した場合は SQL 実行前に停止する。
- C10。Linux amd64 配布物の生成 CLI を追加し、Rust CI の Linux x64 ジョブに再生成・バイト比較・SHA-256 検査を組み込んだ。

## 変更Path

- `crates/awop-control-plane/src/`、`crates/awop-control-plane/tests/{browser_auth_http,database_contract}.rs`
- `.github/workflows/ci.yml`、`.github/CI.md`、`README.md`

## 検証

- `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`cargo test --workspace --locked --offline` の通常140件、CI の YAML／シェル構文確認、`git diff --check` が通過した。
- 通常実行から外れる隔離環境の試験も個別に実施した。承認計画再送、受領上限と排他、Browser の認証・権限、OAuth state、Runner 再接続・失効、同時 Heartbeat、旧 Artifact の復号、復元による旧世代の失効を確認した。
- Finalizer の初回配送と同一結果の再送を別々の隔離 DB で検証した。定期復旧なしで次の Push が一件だけ保存され、旧形式チェックサムが正規化された。
- 空の隔離 DB で計画の読み取りが履歴を作らないこと、SQL の不一致、排他中の適用拒否、全79件の適用、済み計画の拒否、失敗した履歴の保持を確認した。
- 最終作業ツリーと同じソースを Linux amd64 でビルドし、同じバイナリを2回パッケージ化してアーカイブの一致を確認した。展開後の84ファイルの SHA-256 がマニフェストと一致した。
- 展開した配布物で Staging unit の起動手順を実行した。隔離 DB のマイグレーション79件を照合し、不足した Safety 設定を拒否した。既定ポート3001で起動し、受付停止中も Health 200 を返した後に正常終了した。同梱の `awop-db plan-local` は未適用0件を返した。

## Findings

- 固定 Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。ソースの SHA-256 は `dbc1e80a609fec798d1b6766c0b510e08d241637ba38f238c2aba92148c832e5`。外部 CI が固定リビジョンを取得できることは未確認。
- ローカル実行領域に Linux amd64 の `application.tar.gz` を保存した。SHA-256 は `5fb8e4572122a37297f64cd23b93bb8418c08b6a99556920ef39d7943ad1c436`。
- 操作一覧には、Dashboard・Task 詳細、担当変更、Runner 会話・Task 実行・Finalizer の一部を含む13件が部分対応として残る。操作一覧は97件。
- 旧版の Artifact 保持処理も有効参照と参照解除時刻を呼び出し側から受け取る。既存の保存データから解除時刻を確定できず、定期的な自動削除の条件は未確定。

## Follow-up

- C10 の CI 置換は既存 DB Gate と同等の結果を確認してから行う。中央配布フローは Node と Prisma の配布形式を前提にしているため、Rust 配布物の昇格は O2 の接続後に確認する。
- 複数サービスを使う通し確認と切戻しは G1 の範囲。
