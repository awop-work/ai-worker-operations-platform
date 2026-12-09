# AWOP-11-02-R2 実行Summary

- Worker: `coordinator`
- Attempt: Rust合成初期解析のCI実行手順
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T11:17:05Z

## 実行結果

既存のRust合成初期解析テストをCIから呼び出すcomposite actionを追加した。Actionが実行するブロックをそのまま抽出し、非rootのApple Silicon Mac、Runnerの既存子テストと仮0.2.5のAnalyzer、移行SQL 81件を適用した専用PostgreSQLで実行した。合成初期解析が1件成功し、失敗・スキップは0件だった。

## 変更Path

- `.github/actions/run-rust-synthetic-demo/action.yml` — 呼出し元からRunnerのテスト実行ファイル、AppのContents、専用DBを受け取り、既存の `synthetic_demo` だけを実行する。

## 検証

- YAMLの構文解析と、抽出したBashの `bash -n` が成功した。Actionのblobは `51026992`。
- DB入力がない状態と、子が成功して親の試験が0件だった模擬出力を、それぞれ失敗として扱った。作成した一時fixtureが残らないことを確認した。
- [Workerの実行Summary](./20261207T111330Z-slot-1-attempt-02.md)に記載した差分範囲と実行条件を確認した。

## Findings

- 実際の出力では、子Runnerの標準出力が親の試験名と成否の間に入る。完全一致の試験名で起動し、最後のテスト要約で親が1件成功したことを確認した。
- 固定Demoの受入は既存のローカル経路を使う。合成ソースだけを使う今回のCI手順に固定Demoの取得は不要。

## Follow-up

- 子テストを含むRunnerのコミットを確定し、既存のCIが利用できるmacOSと読み取り範囲を確認してActionを接続する。統合版で合成回帰の実行を確認した後に旧TSの同等ケースを外す。
