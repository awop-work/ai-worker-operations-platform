# Rust 移植で残っていた機能差の修正とローカル検証

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`protocol`、`runner`
- Updated At: 2026-11-27T11:23:58Z

## 実行結果

[旧版との照合記録](20261127T102129Z-coordinator-rust-three-repository-parity.md)の機能差に加え、バックアップの一括検査と会話コマンドの再送を修正した。

| 対象 | 変更と確認結果 |
| --- | --- |
| Control Plane・保存済みバックアップ | `awop-db inspect-backups-local <project>` で保存時に検証に合格した全世代を復元せずに検査する。PostgreSQL に5世代を保存し、DB スナップショットと成果物をそれぞれ1世代ずつ破損させると、両方の世代と原因が同じ検査結果に出た。CLI でも破損時の JSON と終了コード 1 を確認した。 |
| Protocol・Runner の会話コマンド | 同じキーの `PLAN_REVISION_REQUEST` で `baseRevision` の `1`、`1.0`、`1e0` を同じ版として照合する。旧表記を保存した Runner の Journal を開き直して完了済み結果を取得でき、`2` に変えた場合は競合になった。 |
| Control Plane・HTTP と初期解析 | 登録済み経路の `OPTIONS` と `Allow` を修正した。認証済み Runner の 2 MiB 超の初期解析を PostgreSQL に保存できた。同じ結果の再送は 204、不正な資格情報は 401、内容が競合する再送は 409 だった。 |
| Control Plane・バックアップの取得と出力 | 12時間間隔の判定、同時起動での重複取得の防止、直近5成功世代の保持、取得・検証失敗時の既存世代の保持を確認した。承認に基づく暗号化出力を旧版の復号・読み込み処理に渡し、対象プロジェクト・世代・DB データが一致した。 |
| Runner・CLI と配布 | `task finalize`、`install --distribution`、単独の `unregister` の挙動を旧版と照合した。単独の登録解除は旧版の実装も終了コード 1 を返す。リリースワークフローを Rust 版の組み立てに接続し、ローカルで生成した未署名 arm64 配布物で CLI 8 ケースと再配置後の検証が通った。 |

## 変更Path

- `control-plane` の `crates/awop-control-plane/src/` 配下の HTTP、初期解析、バックアップ、`awop-db` と関連テスト、`README.md`。一括検査の `backup_integrity.rs` の Git blob は `13214c09d7`。
- `protocol` の `crates/awop-protocol/src/rules/runner/conversation_delivery.rs`（blob `cf51b42857`）。
- `runner` の `crates/awop-runner/src/` 配下の Journal（`conversation/journal.rs`、blob `03385e4000`）、CLI、導入、実行完了処理と関連テスト、および `.github/workflows/runner-release.yml`。

## 検証

- Control Plane の `cargo test --lib --locked --offline` は 140 件成功、20 件は既定で除外。HTTP 契約テスト3件が成功。別途、PostgreSQL 16 にマイグレーション79件を適用し、初期解析の HTTP テストとバックアップの取得・列挙・破損検出・暗号化出力を実行した。
- Protocol のライブラリテスト36件が成功。Runner の `cargo test --workspace --locked --offline -- --test-threads=1` が成功し、Runner ライブラリは265件成功、3件は既定で除外。未署名配布物を用意して `verifies_assembled_arm64_bundle` も個別に実行し成功した。
- Rust の書式と3リポジトリの差分を確認した。配布ワークフローの YAML を解析し、シェル手順10件の構文を検査した。変更は未コミット。

## Findings

Runner は既存の固定 Protocol リビジョン `529b0604741e1a0a2aecc2216fad9d601eb772d6` で検証した。Journal の再送互換はこの組み合わせでも有効。バックアップの定期処理は呼び出し時に期限を判定する。旧版でタイマーから呼び出されていたかは確認できていない。

## Follow-up

今回の変更を含む署名済み DMG の作成・配布、CI・VPS、および実環境での Web・Control Plane・Runner の通し試験は後続の検証対象。
