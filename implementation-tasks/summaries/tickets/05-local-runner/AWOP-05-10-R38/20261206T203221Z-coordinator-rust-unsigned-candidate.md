# AWOP-05-10-R38 実行Summary

- Worker: Coordinator
- Attempt: macOS Rust Runnerの未署名候補を生成
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-06T20:32:21Z

## 実行結果

Runner `6c62899` に通常起動の準備通知を含む候補を重ね、次のローカル候補を0.2.3とした。Workerが版とRustビルドを揃えた後、隔離作業ツリーに不足していた型定義とProtocolのTypeScriptパッケージを既存の依存から補い、既存の配布スクリプトでmacOS arm64用の未署名Appを生成・検証した。

## 変更Path

- `package.json`、`package-lock.json`、`crates/awop-runner/Cargo.toml`、`Cargo.lock` のRunner版。
- `dist/g1-readiness-candidate/awop-runner-0.2.3/` の未署名Appとマニフェスト。

## 検証

- `npm run release:bundle` と `npm run release:verify` が成功した。マニフェストの版は0.2.3、`signed` と `notarized` はともにfalse。
- マニフェストのSHA-256は `3d9309007913cef5dcce8d1912d4cde24afcb3bf5aa4ee5519f7cae4a8b12cd5`、App内のRust実行ファイルは `d78a31c56a661b74a7dba2057315e1be40af19bd6489f7ab90b87769efa6f9b4`。固定Nodeアーカイブのチェックサムも照合した。

## Findings

- RustコンパイルにはProtocol `9211f9b` のローカル候補を使用した。検証後に一時的なCargo設定とlock差分を復元し、Runnerの依存先を公開済みの元の固定先に戻した。[Worker実行記録](20261206T202448Z-slot-1-attempt-01.md)
- Rustの既存未使用コードに関する警告とSwiftのサンドボックス警告が出た。Appの生成と検証は終了コード0だった。

## Follow-up

- 現行候補を公開済みProtocolの固定先で再ビルドし、既存の署名・公証手順を通してStagingで検証する。
