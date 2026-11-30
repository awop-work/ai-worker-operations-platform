# rust-r6-runner-artifacts 実行Summary

- Task: rust-r6-runner-artifacts
- Worker: slot-1
- Attempt: 63140fa8-a53d-4531-b080-5fc78aff9eda
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T08:23:51.857Z

## 実行結果

指定の1ファイルパッチを適用し、旧 Uint8Array の wire 表現とプロセス内 receipt tracking を合成送信境界に追加しました。

## 変更Path

- crates/awop-runner/src/artifacts/send.rs

## 検証

- shasum -a 256 <指定パッチ>: 指定 SHA-256 c09702324045e0a34cdd41da7c1dfa10ea2718ad42dc66c9e0f688a983bac1f0 と一致。
- git apply --check --whitespace=error <指定パッチ>: 成功。
- shasum -a 256 crates/awop-runner/src/artifacts/send.rs: 実ファイルの SHA-256 が指定値 aa64ff0e6471f5b0f4ff3784dea684c97355465115e3ceaff388e9648d31ab43 と一致。
- cargo +stable test --offline --locked -p awop-runner --lib artifacts:: -- --test-threads=1: artifacts を登録した一時コピーとローカル Cargo キャッシュで実行し、11 件成功。未使用関数の警告が 1 件。
- Node.js Uint8Array wire fixture comparison: 旧 TypeScript の JSON.stringify と SHA-256 の方法で合成バイト列を比較し、Rust fixture と一致。固定 Protocol の広範な Node 比較は以前の報告を参照し、今回再実行していない。
- rustfmt +stable --edition 2024 --check crates/awop-runner/src/artifacts/send.rs: 成功。
- git diff --check: 成功。対象ファイルは未追跡のため、この検査には含まれない。
- git diff --no-index --check /dev/null crates/awop-runner/src/artifacts/send.rs: 空白エラーの出力なし。差分が存在するため終了コード 1。

## Findings

- 報告（未検証）: 合成テストでバイト不一致と gap の拒否、偽 ACK を Unknown として扱い、観測によって送信を確認するまで成功扱いしない動作を確認した。
- 報告（未検証）: 実 shared runtime、実認可、外部通信への接続は検証していない。既存の未コミット差分は保持した。

## Follow-up

- R7 サービス統合で実 shared runtime、認可、外部通信を接続・検証する。
