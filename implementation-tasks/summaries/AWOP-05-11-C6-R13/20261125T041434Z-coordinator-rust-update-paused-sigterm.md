# AWOP-05-11-C6-R13 Rust 更新休止モードの正常停止

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-11-25T04:14:34Z

## 実行結果

署名済み候補では、休止起動を確認したプロセスに `SIGTERM` を送るとシグナル終了し、ローカルソケットが残った。変更後の Rust 実行ファイルでは `SIGTERM` を受けて休止モードから正常に戻り、既存の終了処理によりソケットとサービスロックを解放した。

## 変更Path

- `crates/awop-runner/src/runtime.rs`
- `crates/awop-runner/src/runtime/shutdown.rs`

## 検証

- 固定 Protocol とオフライン Cargo キャッシュで、テストと Runner CLI をビルドした。
- 休止モードの対象テスト1件が Apple Silicon の macOS で成功した。合成登録を使用し、対象 PID の正常終了、ソケットとロックの解放、登録と操作 Journal の保持を確認した。
- 合成 HOME で実行ファイルを2回起動した。いずれも終了コード0でソケットを解放し、2回目の起動でもロックを取得できた。登録と Journal のバイト列は変わらなかった。
- 同じソースの Runner ライブラリは205件成功、失敗0件。除外表示の2件は親テストが個別に起動する合成子プロセス用エントリだった。

## Findings

- Worker の第2試行では、報告に並行作業の通信ファイルが含まれ、実行基盤の範囲検査で回収されなかった。Coordinator は上記の2ファイルを対象に独立検証を行った。
- 通常の常駐モードでは解析、会話および Task の子プロセスの終了を確認する処理が残る。

## Follow-up

- 通常の常駐モードで、通信を中断し、新規受領を閉じ、所有する処理の終了確認まで待つ動作を移植する。Control Plane との結合確認は Runner 実装を揃えた後に行う。
