# AWOP-10-03-R2 実行Summary

- Worker: `coordinator`
- Attempt: 更新後のRust CI実DBステップのローカル再現
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T10:50:01Z

## 実行結果

Control Plane `3dc0c73` 上の作業ツリーで、Rust CIの実DBステップを専用PostgreSQL 16で実行した。移行SQL 81件を適用し、復元の正常系と拒否系を含む45試験が成功した。失敗・スキップは0件。試験用のPostgreSQLコンテナは終了後に削除した。

## 変更Path

- `.github/workflows/ci.yml` — 正常系の後で専用の復元元と復元先を初期化し、別の成果物出力先で復元拒否を検証する9行を追加。
- `crates/awop-control-plane/src/backup_local_test.rs` — 別Projectのバックアップを指定したときに、アーカイブ適用も成果物先の生成も起こらないことを確かめる14行を追加。

## 検証

- `Run Rust database contract tests` のrunブロックを `CI=true` で実行した。正常復元、改変アーカイブ・別Project・削除台帳の異常による停止、バックアップ保持の各試験を確認した。
- `git diff --check`、実DBステップの `bash -n`、対象ファイルの `rustfmt --edition 2024 --check` が成功。追加ブロックを除いた内容は事前の2ファイルと一致した。

## Findings

- 初回のローカル再現は43件成功、1件失敗。再現環境で `CI=true` を指定しなかったため、保持試験がCI専用DBの使用を拒否した。再実行では既存のガードを通過した。
- [Workerの実行Summary](./20261207T104554Z-slot-1-attempt-01.md)は `partial`。Workerが未確認とした差分の限定と実DBでの動作は、この記録で確認した。

## Follow-up

- GitHub Actionsでの同じステップの実行と、Rust配布手順のStaging検証が残る。
