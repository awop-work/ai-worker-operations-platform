# rust-runner-distribution-cutover 実行Summary

- Task: rust-runner-distribution-cutover
- Worker: slot-1
- Attempt: 68817e71-8a23-4f33-ac71-7e25905480ec
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-29T16:54:10.492Z

## 実行結果

旧 Node アプリを生成せずに Rust Runner の unsigned 配布物を組み立て、公開の起動・ビルド・配布コマンドと CI を切り替えました。実 Bundle の起動と解析器は確認できましたが、切り替え先の既存 Rust runtime に post-Revert 通知の新規 enqueue 経路が見つからず、配布切り替えの機能影響が残っています。

## 変更Path

- .github/workflows/ci.yml
- .github/workflows/runner-release.yml
- README.md
- package.json
- scripts/build-runner.sh
- scripts/runner-release.sh
- scripts/start-runner.sh
- xtask/src/assemble.rs
- xtask/src/dmg.rs
- xtask/src/main.rs
- xtask/src/package.rs
- xtask/src/source.rs

## 検証

- cargo test --locked --offline -p awop-runner-xtask: 成功。6 件成功、1 件は実 Bundle を必要とするため通常実行では ignored。
- AWOP_UNSIGNED_FIXTURE=<unsigned bundle> cargo test --locked --offline -p awop-runner-xtask package::tests::verifies_assembled_arm64_bundle -- --ignored: 実際に生成した unsigned Bundle を使い、staging と既存出力の拒否を確認。1 件成功。
- git diff --check: 成功。
- cargo fmt --all -- --check: 成功。
- CARGO_NET_OFFLINE=true npm run build: 成功。Rust の既存の未使用コード警告と Swift 実行中の sandbox 警告は出たが、ビルドは正常終了。
- CARGO_NET_OFFLINE=true npm run release:bundle -- --node-runtime <runtime> --output <temporary directory>: 成功。旧 Node アプリを介さず実 Bundle を生成し、公開の release:verify、Rust CLI の不正入力拒否、同梱 TypeScript 解析器の graph version 1 を確認。
- CARGO_NET_OFFLINE=true npm start -- --help: 成功。Swift Host 経由で Rust CLI のヘルプを表示。
- npm run release:sign-notarize -- --distribution <unsigned bundle> --node-archive <invalid archive> --output <temporary directory>: 固定外アーカイブを署当前に拒否。unsigned Bundle は --require-signed 検証でも拒否された。実際の署名処理は実行していない。
- CARGO_NET_OFFLINE=true npm run release:bundle -- --node-archive <invalid archive> --output <temporary directory>: 固定外アーカイブの checksum を拒否し、配布物を作成しなかった。
- bash -n scripts/build-runner.sh scripts/runner-release.sh scripts/start-runner.sh: 成功。両 workflow の YAML と run ブロックの shell 構文も検証済み。

## Findings

- 報告（未検証）: 既存 Rust runtime の post-Revert 処理は既存 outbox の保留通知を処理するが、新規 confirmation の enqueue 呼び出しはテスト内にしか見つからなかった。該当 runtime は指定された書き込み範囲外。
- 報告（未検証）: unsigned 配布物はディレクトリとして生成し、DMG は署名・notarization 後に生成する構成に変更した。
- 報告（未検証）: 固定 Node アーカイブは Runner checkout 内に見つからず、その正しいアーカイブを使う成功経路は未検証。署名、notarization、実 DMG、GitHub Actions の実行も依頼された制約により未実施。
- 報告（未検証）: 正式 requirements 文書は Runner の read scope 外のため読まず、提供された task contract と project guidance を根拠に作業した。
- 報告（未検証）: 編集中の初回 cargo test はファイル置換と重なって失敗したが、最終実行は成功した。追加スモークの初回 2 件は zsh の予約変数を使用して失敗し、変数名を修正して再実行した。
- 報告（未検証）: プロセス状態の確認は実行環境に拒否された。一時検証ディレクトリの削除コマンドも実行環境に拒否されたため、削除せず検証を続行した。

## Follow-up

- 配布切り替え前に、書き込み範囲外の crates/awop-runner/src について post-Revert confirmation の新規生成・enqueue と要件の整合を確認し、必要な修正範囲を指定してください。
