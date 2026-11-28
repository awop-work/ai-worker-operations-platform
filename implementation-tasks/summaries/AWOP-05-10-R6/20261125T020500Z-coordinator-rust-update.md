# AWOP-05-10-R6 Rust 版の手動更新と休止起動

- 実行担当は Coordinator。2026-11-25 UTC に `awop-runner` の作業ツリーへ反映した。Worker 試行の判定は変更要求。旧版の停止を確認できないときに候補が残って再試行を妨げる問題と、休止起動の実装不足を調査し、Coordinator が後続差分を実装した。
- `crates/awop-runner/src/installation/{install,update,mod}.rs` で署名済み App の検証、旧版の停止確認後の `current` 切替、休止起動を接続した。新しい実行がないと確認できる場合に限り旧版に戻す。起動の成否を確認できない場合は候補版と作業状態を保持する。
- `crates/awop-runner/src/{main.rs,runtime.rs,runtime/status.rs}` で、更新直後のプロセスが外部通信を始めず、所有者限定のソケットで休止状態と PID を返すようにした。通常起動は既存の `awop-runner start` から行う。
- 最終コードの `cargo test --workspace --locked --offline` は 214 件成功、3 件除外。Swift Host と Rust Runtime を含む Apple Silicon の未署名 App を組み立てて検証した。合成 HOME で Swift Host 経由の休止起動、PID 照合、二重起動の拒否、登録と Journal の保護を確認した。Runner 作業ツリーで書式と差分を確認した。
- Rust 配布ワークフローの候補を用意し、YAML とシェルブロック10件の構文、および現行ファイルへの適用を確認した。正式ワークフローの切替、署名、公証、実 LaunchAgent と既存登録を使った切替検証は未実施。
