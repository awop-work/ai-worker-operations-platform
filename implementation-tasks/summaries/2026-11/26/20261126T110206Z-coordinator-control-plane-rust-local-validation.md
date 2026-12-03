# Control Plane Rust 移植 C1〜C10 のローカル検証

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T11:02:06Z

## 実行結果

Control Plane の作業ツリーに Rust の実装を反映し、同じソースから macOS arm64 と Linux amd64 の配布候補を生成した。実 Runner・Web との統合、配布先での切替、外部サービスを使う動作確認は今回の検証範囲から外した。

| 作業群 | ローカルで確認した範囲 |
| --- | --- |
| C1 | Axum の HTTP 操作一覧、既存 PostgreSQL スキーマとマイグレーション履歴、起動と Health |
| C2 | Browser Session、CSRF、Project の権限、Runner 認証と失効、復元世代の境界 |
| C3 | 依頼と会話、契約再承認、初期 Task Plan、仕様変更と競合時の Human Gate、古い版と重複の拒否 |
| C4 | Claim と変更予約の同時競合、受領の再送、CLI 切断後の Session 更新と再開 |
| C5 | 調査結果と Gate の同時保存、検証失敗後の再計画、実装停止時のチェックポイント要求と承認先 |
| C6 | 旧形式を含む Finalizer の段階継続、取消結果の再処理、統合確認専用の証跡と通常結果の区別 |
| C7 | 保存済み Map と Draft、既存権限による確定、増分反映、競合時のロールバック |
| C8 | Artifact 暗号形式の相互読み込み、保持と削除、バックアップ世代の読戻し、復元後の旧世代の失効、Provider 監査 |
| C9 | マイグレーション運用 CLI、安全キューの再起動後の復旧、新規受付停止中の参照と正常終了 |
| C10 | ロック付きの両環境ビルド、配布候補のマニフェストとチェックサム、同梱ファイルを使った隔離 DB 起動 |

## 変更Path

- Control Plane の `crates/awop-control-plane/src/`、`README.md`。個別の差分と検証は [CLI Session 再開](../../tickets/09-interface-and-artifacts/AWOP-09-22-C1/20261126T105436Z-coordinator-rust-cli-session-resume.md)、[Provider 監査](../../tickets/09-interface-and-artifacts/AWOP-09-21-C10/20261126T105436Z-coordinator-rust-provider-execution-audit.md)、[通常 Runner 結果](../../tickets/10-deployment-and-quality/AWOP-10-02-C1/20261126T105436Z-coordinator-rust-ordinary-runner-results.md) の記録を参照。
- 配布候補は共通基盤の実行領域に保存した。ファイル名は `awop-control-plane-macos-arm64-preview.tar.gz` と `awop-control-plane-linux-amd64-preview.tar.gz`。

## 検証

- `cargo fmt --all -- --check`、全 Target の `cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`git diff --check` が成功した。通常の `cargo test --workspace --locked --offline` は135件成功した。隔離 DB を要する対象テストは別に実行した。
- 隔離 PostgreSQL で、CLI 接続断からの同時再開が新しい実行・Lease・指示を各1件だけ作成することを確認した。旧 Session、保持中の旧 Lease、手動停止中の要求は拒否した。
- 旧形式の通常結果を実行開始直後から受け付け、再送しても結果と Provider 監査は各1件だった。再起動後は安全キューを処理し、現行の実行と Lease を維持した。統合確認の指示に通常結果を送ると拒否し、結果が DB に残らないことを確認した。
- `cargo build --workspace --release --locked --offline` が macOS arm64 と Linux amd64 で成功した。各配布候補の84ファイルの SHA-256、両環境のソース・ロック・97件の操作一覧が一致した。
- Linux 版は、同梱 CLI で79件のマイグレーション履歴を照合し、起動後に Health 200 を返して正常終了した。macOS 版は認証済み参照と Health がともに200で、保守開始後の新規解析受付は503となり、SIGTERM で正常終了した。

## Findings

- Control Plane の基準 Commit は `26d945574c212d03804845a25b5774eaf7e9a23f`。配布候補のソース SHA-256 は `a198738e51ba4c33bd82f607a5992126e35ce59a0ecbb50d46ee7b0d5063ca4f`。Protocol の固定リビジョンは `529b0604741e1a0a2aecc2216fad9d601eb772d6` で、ローカルの Git オブジェクトから検証した。
- `awop-control-plane --routes` では、97操作中84操作が実装済み、13操作が部分対応。部分対応は Dashboard・Task 詳細、担当変更、会話・Task 実行・Finalizer の一部。
- Artifact 保持の参照照合と本番定期実行の接続は残っている。旧スキーマで全参照の解除時刻を確定できなかった。根拠は [Artifact 保持の調査記録](../../tickets/09-interface-and-artifacts/AWOP-09-08-R2/20261126T045324Z-coordinator-rust-retention.md)。
- `spec:deployment/staging/systemd/awop-control-plane.service` は現行の Node 配布物を起動する構成。Control Plane の `.github/CI.md` が定める DB Gate の代替を確認できていない。固定 Protocol リビジョンが外部 CI から取得できることも未確認。
- Control Plane の Rust 差分はローカル作業ツリーにある。

## Follow-up

- C10 の systemd・CI 置換は、O2 の Rust 配布経路と合わせて検証する。既存の DB Gate を引き継ぎ、同じ配布物を Staging から昇格できることを確認する。
- 部分対応の操作は、既存の入力と結果の組み合わせごとに差分を確定する。実 Runner・Web との互換性と切戻しを G1 で確認する。
