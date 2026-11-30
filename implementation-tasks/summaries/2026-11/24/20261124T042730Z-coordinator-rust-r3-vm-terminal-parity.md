# Runner R3 の VM 起動と終了後診断

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T04:27:30Z

## 実行結果

Runner `84ab9b88` と Rust 候補を比較した。固定の CLI 起動引数と VM 起動前チェックを受け入れた。VM の終了後診断に互換性の差があり、境界本体を差し戻した。

## 変更Path

- Coordinator は Runner の製品ソースを変更していない。比較用の合成入力は共通基盤の作業領域に保存した。
- Runner の作業ブランチには Rust crate、Cargo の設定とロックファイル、ツールチェーン設定、ビルド出力の除外がある。旧版の `src/`、`tests/`、パッケージ定義の追跡差分はない。

## 検証

- `84ab9b88` を TypeScript 6.0.3 で再ビルドした。起動引数1件と VM 起動前チェック11件が通り、Rust の比較も通った。[起動引数](20261124T035215Z-rust-r3-runner-vm-startup-args-slot-1-attempt-02.md) [VM 起動前チェック](20261124T035338Z-rust-r3-runner-vm-admission-slot-1-attempt-03.md)
- R3〜R8 の登録済み検証が参照する旧版テスト28件と、その Runner コンパイル済みソースは再ビルドした出力と一致した。
- VM 境界の候補 `2170b2dc` は Rust の範囲を限定したコンパイルと書式確認を通過した。合成 Host の正常終了後、同じ実行の診断を読むと解放済みの資源が保持扱いとなり、比較に失敗した。[Worker 報告](20261124T035551Z-rust-r3-runner-vm-boundary-slot-1-attempt-02.md)

## Findings

- 旧版は終了後も診断結果を読み取れ、診断の取得によって資源の解放状態が変わることはない。Rust 候補は終了済みハンドルの診断を拒否する際に保持状態を更新していた。
- Task・Worktree・Binding を、同じ Worktree を発行した所有者と照合する検証も境界の受入条件に加えた。

## Follow-up

- VM 境界の修正版で、終了後診断と次の起動、同じ所有者による取消、異なる所有者の拒否、解放未確認時の保持を再検証する。受入後に R3 のサービス入口へ接続し、R4〜R8 を依存順に進める。
