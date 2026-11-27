# AWOP-05-11-C6-R12 Runner の Lease 照会と Protocol 固定

- Worker: Coordinator
- Attempt: ローカル Protocol 固定参照の反映
- Outcome: completed
- Execution Repository: `protocol`、`runner`、`control-plane`
- Updated At: 2026-11-25T09:47:36Z

## 実行結果

Lease 照会を `awop-protocol` の作業ブランチで `529b0604741e1a0a2aecc2216fad9d601eb772d6` にコミットした。Runner の Cargo 依存と配布物の契約確認、Control Plane の npm 依存を同じ SHA に固定した。両リポジトリの作業ツリーに、試験用 Runner の Worktree 準備前と実行直前の照会、および Control Plane の読み取り専用の照会を反映した。

## 変更Path

- Protocol: `openapi/runner-task.yaml`、`schemas/runner/task-lease-check.schema.json`、`runner-api/task-lease-check.ts`、Rust／TypeScript 生成物と契約テスト
- Runner: `Cargo.lock`、`crates/awop-runner/Cargo.toml`、`crates/awop-runner/src/transport/lease_check.rs`、`crates/awop-runner/src/runtime/installed_vm_task.rs`、`crates/awop-runner-release/src/verify.rs`
- Control Plane: `package.json`、`package-lock.json`、`src/app/api/runner/v1/tasks/lease-check/route.ts`、`src/control-server/runner-transport/`、対象テストとテスト用 TypeScript 設定

## 検証

- Protocol は生成物と契約ダイジェストの再現、TypeScript テスト257件、Rust テスト37件、固定アーカイブの npm build・pack と `sourceCommit` の照合に成功した。固定の旧版と比較する全契約検証と、Rust／TypeScript の Browser wire 往復テストにも成功した。
- Runner はローカルの Git オブジェクトから固定 SHA を取得し、`cargo test --workspace --locked --offline` 相当で278件に成功した。別実行で試験用起動の認可再確認1件も通過した。埋め込み Protocol SHA の照合と `cargo fmt --all -- --check` も成功した。
- Control Plane は固定アーカイブのパッケージでアプリの型検査、テストビルド、対象テスト31件、変更範囲の ESLint に成功した。npm のオフライン再計算は更新済み lockfile を変更しなかった。
- 変更先の `git diff --check` と、検証したファイルとの同一性を確認した。Protocol 全体の `rustfmt` は既存ソースに整形差分があり、追加した手書き Rust は整形済み。

## Findings

- 認証済みの照会は、対象 Session、送信済み Command、実行、Claim、Lease が一致する場合のみ残りの有効時間を返す。Control Plane の対象テストでは照会時の読み取り専用トランザクションを確認した。
- Protocol の固定 SHA はローカルにある。Runner と Control Plane の変更もローカルの作業ツリーにある。

## Follow-up

- 別環境から固定 SHA を取得するには Protocol のコミットを共有する。実 Control Plane とインストール済み Runner の統合および、この SHA を含む配布物での受入は別途確認する。
