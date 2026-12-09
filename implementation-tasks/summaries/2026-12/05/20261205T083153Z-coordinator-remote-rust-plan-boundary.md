# G2 VPS側のマイグレーション計画照合

- Worker: coordinator
- Attempt: 読み取りレビューの受け入れ
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T08:31:53Z

## 実行結果

VPS側の計画照合をRustへ移すには、現行の配布経路が扱う既存Rust成果物との整合が必要。最初から新しい `awop-db plan-local` 引数を必須にすると、対応前のコミットからビルドした成果物や、既存の検証済み成果物が適用前に止まる。 [調査報告](20261205T081011Z-review-g2-verified-rust-migration-plan-slot-1-attempt-01.md)

## 検証

- 両環境の `remote-deploy.sh` は、展開した `awop-db` のファイル検証後に、計画を読み取り、事前検査済みの名前・順序・チェックサムと照合する。後続の適用でも同じ計画を使い、DBロック内で再確認する。
- `awop-control-plane` の `crates/awop-control-plane/src/bin/awop-package-release.rs` が検証した `awop-db` を成果物へ収録する。現行の `awop-db.rs`（`490ceb29`）では `plan-local` の追加引数を受け付けない。
- 通常のビルドは指定コミットを使う。既存の保持済み成果物も同じ配布ラッパーを通る。両方のソースを確認した。VPSの `sudo` を通した標準入力の読取りは未実証。

## Follow-up

互換性に関わらない配布ジョブ側のStaging成功記録を先に移す。VPS側の照合は、既存成果物を維持できる経路で検証する。
