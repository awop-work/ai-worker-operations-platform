# R2-W08 Rustの標準名を含む増分更新の再検証

- Worker: Coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: runner、spec
- Updated At: 2026-12-19T03:57:19Z

## 実行結果

[Runner #88の指摘](https://github.com/awop-work/awop-runner/pull/88#pullrequestreview-6421275711)を対象版 `741756cc9e19` で再現した。ローカルの依存先だけを変更しても、同じ関数に `Some`、`Ok`、`Err`、`drop` のいずれかが残ると更新案が返らなかった。[増分更新の条件](../../../../requirements/08-maps.md#135-増分更新)と[AC-12](../../../../requirements/12-acceptance-scenarios.md#ac-12-構成マップの増分更新)に照らし、[標準名と同名の定義を区別する修正](../../../17-phase-2/tickets/AWOP-17-16-C9.md)を `0b58fc5b60d6` に反映した。

[資料 #296の指摘](https://github.com/awop-work/ai-worker-operations-platform/pull/296#pullrequestreview-6421275875)を受け、[差分と周辺の再解析](../../../17-phase-2/tickets/AWOP-17-16-C1.md)、[参照先の照合](../../../17-phase-2/tickets/AWOP-17-16-C7.md)、[未解決参照の扱い](../../../17-phase-2/tickets/AWOP-17-16-C8.md)の3件をいったん完了数から外した。同じ修正版で受け入れ条件を確かめてから3件を戻し、修正1件（2人日）を加えた。[R2-W08](../../../EXECUTION_ORDER.md#r2-w08)は18件完了。第2フェーズは207件中163件完了、見積もりは計655人日。

## 変更Path

- Runnerの `crates/awop-runner/src/analysis/rust/mod.rs` で標準の呼び出し、明示的な読み込み、同名の内部定義を区別する。照合に使うモジュールの経路はRunnerの内部だけで扱う。試験は同階層の `incremental.rs` と `multilingual/tests.rs` に追加した。
- 資料の `implementation-tasks/17-phase-2/tickets/`、`EXECUTION_ORDER.md`、`PHASE_2.md` と検証記録を更新した。

## 検証

- [初回の実装](../../tickets/17-phase-2/AWOP-17-16-C9/20261219T034726Z-slot-1-attempt-01.md)で4つの標準名をそれぞれ確認した。追加試験で、別モジュールの同名関数があると内部参照の消失を見逃したため差し戻した。
- [再修正](../../tickets/17-phase-2/AWOP-17-16-C9/20261219T035509Z-slot-1-attempt-02.md)では兄弟・入れ子のモジュールと、標準名の利用、モジュール内と関数内での明示的な読み込みを組み合わせた6通りで、依存の消失と宣言順の入れ替えを区別できた。増分解析10件、Git読み取り8件、複数言語6件が合格（重複1件）。整形、全ターゲットの型検査、差分の空白検査も通った。コンパイル時の警告は残る。
- 同じ3ファイルを別の作業領域に移し、合成したローカルGitで32件に合格した。別ファイルの呼び出し元、親モジュールでの標準名の無効化、同名の内部定義や別名の変更、Pythonとの混在を含む。未解決の読み込みと呼び出しを区別し、確定した新しい依存だけを残した。
- 既存試験で、更新範囲をまたぐ依存、改名・分割、版の競合、読取制限と取消しも確認した。

## Findings

Workflow #11、Control Plane #208、Web #74は前回確認した版のままで、追加の指摘はなかった。構造上の変更はRust解析器の参照判定に限り、共通の解析結果の形式、DB、権限、依存パッケージは変更していない。

## Follow-up

参照元のモジュールを特定できない場合や、同名のローカル定義と標準の呼び出しを区別できない場合は更新を保留する。今回確認したのは更新案まで。[通常起動からのマップ取得、保存と履歴表示](../../../17-phase-2/tickets/AWOP-17-16-C4.md)は後続で確認する。
