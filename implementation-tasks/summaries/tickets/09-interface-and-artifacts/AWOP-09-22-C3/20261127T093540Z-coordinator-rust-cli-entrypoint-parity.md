# AWOP-09-22-C3 Runner の Finalizer・導入・解除 CLI の互換性

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-11-27T09:35:40Z

## 実行結果

固定旧版 `84ab9b88b281af2aac237c1239f0b1e0951f273a` が公開する `task finalize`、`install --distribution`、`unregister` は、Rust 配布候補の同じ入口では処理できない。[CLI 契約](../../../../09-interface-and-artifacts/tickets/AWOP-09-22-C3-runner-cli-coordinator.md)

## 変更Path

なし。

## 検証

固定旧版から抽出した `src/runtime/cli.ts` の3コマンドを、テスト用の処理先で実行した。各処理先を1回呼び出して終了コード0。macOS の署名済み更新候補 0.1.32 の Rust バイナリを隔離 HOME で実行すると、同じ3コマンドが終了コード1となった。Git 操作、導入、登録解除は合成応答のため実行していない。

## Findings

現行 `crates/awop-runner/src/main.rs` は `task finalize` を許可一覧で拒否する。残る2コマンドは旧 Node 入口へ委譲される。 `crates/awop-runner-release/src/verify.rs` は新配布物にその旧ランタイムが入っていないことを要求する。サーバー発行の Finalizer を取る常駐経路や App の導入・解除とは入口が異なる。

## Follow-up

旧 CLI と同じ引数・応答で、既存の Rust 処理を呼べるかを確認する。
