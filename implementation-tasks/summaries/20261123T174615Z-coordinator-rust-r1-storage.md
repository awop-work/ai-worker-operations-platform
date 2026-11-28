# Runner R1 保存形式の移植

- Worker: Coordinator
- Attempt: 保存形式の分割と受入
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-23T17:57:44Z

## 実行結果

Runner のローカル作業ブランチ `codex/rust-runner-migration` で、保存 JSON の共通処理、Journal v1 のファイル読み書き、Checkpoint v2 のチェックサム・ファイル読み書きを受け入れた。Journal と Checkpoint の共有範囲を保存 JSON に絞り、独立した作業として Worker に割り当てた。

## 変更Path

- `crates/awop-runner/src/state/legacy_codec.rs`、Cargo モジュールの宣言。 [保存 JSON の報告](20261123T173755Z-rust-r1-runner-journal-codec-slot-1-attempt-02.md)
- `crates/awop-runner/src/state/journal_document.rs`。 [Journal ファイルの検証](20261123T175656Z-rust-r1-runner-journal-document-slot-1-attempt-03.md)
- `crates/awop-runner/src/state/checkpoint.rs`。 [Checkpoint の検証](20261123T175451Z-rust-r1-runner-checkpoint-slot-1-attempt-03.md)

## 検証

- 保存 JSON は旧版の通常・数値キーの列挙、重複キー、非有限数値、単独 UTF-16 サロゲート、160階層の値を照合した。
- Rust が書き直した Journal 4件を旧 TypeScript Journal API が読み戻し、元の旧版データと同じ一覧を返すことを確認。不在・読み取り失敗・破損・rename 失敗とファイル 0600／ディレクトリ 0700 も検証した。
- Checkpoint のチェックサムは保存済みとチェックサム付与前を合わせた8ケースで一致し、改変時の不一致を検出した。旧版から Rust 出力を読み戻し、同じ ID とチェックサムを確認した。途中の書き込みを子プロセスのファイルサイズ上限で失敗させても、直前の保存ファイルを保持し、未完了ファイルが残らないことを確認した。
- Rust 1.99.1 の `cargo check --offline --locked`、workspace の書式検査、Checkpoint 単体の書式検査、未追跡分を含む差分検査が通った。
- R2 用に旧版の `registration.json` v2 と再認証の6ケースを隔離領域で記録。同一登録で世代が同じか進む2件を受け入れ、世代の後退と登録 ID・所有者・接続先の不一致4件を拒否することを確認した。

## Findings

- Journal 本体は Cargo workspace に入り基本操作が増えた。3回目の試行ではファイルの読み書きが旧コードのままで、保存順と値の互換差が残った。新しい読み書きモジュールに接続し、再送と状態遷移を照合する。 [Journal 本体の試行03](20261123T174002Z-rust-r1-runner-journal-slot-1-attempt-03.md)

## Follow-up

- Journal の操作 API と受入済みの保存処理を接続し、Journal と Checkpoint を起動時の LocalState に組み込む。R2 の登録情報タスクは R1 の受入に依存する。
