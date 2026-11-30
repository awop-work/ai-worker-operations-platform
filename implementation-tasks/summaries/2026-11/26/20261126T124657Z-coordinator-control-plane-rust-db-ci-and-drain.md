# Control Plane Rust の承認・Map・DB CI

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T12:46:57Z

## 実行結果

[前回の受領・再送・Linux 配布の記録](20261126T123021Z-coordinator-control-plane-rust-local-acceptance.md) から、旧版との差と配布手順を再検証した。

- C3。Runner CLI の Request 認可に、旧版が参照する `REQUEST_CREATE` の保存済み有効フラグを追加した。無効時は承認・Command・Request 状態を更新せず拒否する。
- C7。Dashboard と Task 詳細は、対象 Repository・現行世代の `REPOSITORY_CODE_GRAPH` から基準を選ぶ。新しい `IMPACT` が同じ Repository にあっても基準に使わない。
- C9。受付停止中は、Web と Runner CLI から新たな承認を受け付けない。処理済みの同一承認の再送には保存済みの応答を返す。旧 Finalizer の完了済み Commit と保留中の Draft PR も同じ応答を再送し、新しい Command は作成しない。
- C10。Rust CI は既存の合成 PostgreSQL セットアップを再利用し、`awop-db` で全マイグレーションを適用して依存する20件の DB 試験を実行する。Staging と Production の unit は同じ Rust Release を起動できる。

## 変更Path

- `crates/awop-control-plane/src/{browser_dashboard_maps,browser_finalizer_start,runner_conversation_context,request_approval,request_cli_approval}.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `.github/{CI.md,workflows/ci.yml,actions/setup-database-integration/action.yml}`
- `spec` の `deployment/production/systemd/awop-control-plane.service`、`scripts/deployment/awop-runtime.test.ts`

## 検証

- `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`cargo test --workspace --locked --offline` が通過。通常試験140件。
- 新設した Rust CI の DB ステップをローカルの隔離 PostgreSQL でそのまま実行した。79件の適用と20件の試験が通過した。認可と承認の再送、同時 Heartbeat、受領上限、初期計画、Map と初期解析、Finalizer、Project 削除、Artifact 保持と再試行、復元世代を確認した。
- 旧版の `awop-04-13-result-continuation.test.ts` を別の隔離 DB で実行し、11件が通過した。Rust Finalizer の同一再送は `SIGUSR1` で受付を停止して再現し、修正前に 409、修正後に保存済み応答を返すことと Command 件数の不変を確認した。
- `node --test scripts/deployment/awop-runtime.test.ts` 4件と `npm run check:deployment` 両環境が通過した。
- Linux amd64 用 Release を同じバイナリから2回生成し、アーカイブのバイト一致と展開後の84ファイルの SHA-256 を照合した。固定 Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。アーカイブ SHA-256 は `735ab999e8b65af8fa59ac55b0de33f2179c76c2aa91a3e1e15ce6a39e9204f1`。
- 同じアーカイブで Staging と Production の unit の `ExecStart` を隔離 Linux でそれぞれ実行した。既存 DB の79件、Safety 設定不足の起動拒否、受付停止中の Health 200、正常終了を確認した。

## Findings

- 既適用の Runner 会話結果の同一再送は、旧版も状態を変更せず `DUPLICATE` を返す。旧 Runner CLI の会話の読み取りと書き込みはどちらも `REQUEST_CREATE` を参照する。
- 旧版の Runner Command Claim にも候補上限32件と候補単位の認可がある。候補上限単独を移植の回帰とする根拠は得られなかった。
- 操作一覧97件のうち13件には部分対応の表示を維持した。Dashboard・Task 詳細、担当変更、Runner 会話・Task 実行・Finalizer の全分岐で旧版と同等かは確認が残る。

## Follow-up

- 旧 TypeScript の DB Gate は旧 Runtime の検証に使っている。Rust の試験との照合後に移管する。
- C8 の保持・再試行は隔離 DB で確認した。参照解除日時の根拠がない既存 Artifact は、自動削除の対象を安全に確定できない。[既存参照の調査](20261126T112330Z-cp-c8-artifact-reference-parity-slot-2-attempt-01.md)
- 中央の Staging と Production の `deploy.sh` は同梱 Node を要求する。Staging で検証した版の Production 昇格は、中央配布手順 O2 の Rust 対応が前提。実 Web・Runner・Control Plane の組み合わせ、切替と切戻しは G1 で確認する。
