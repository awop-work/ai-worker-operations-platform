# AWOP-11-02-C1 実行Summary

- Worker: `coordinator`
- Attempt: Rust合成初期解析のGitHub実行と旧検証条件の追加
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-07T12:22:38Z

## 実行結果

検証ブランチ `52dbf82` の[GitHub Actions](https://github.com/awop-work/awop-control-plane/actions/runs/47814544822)でRust合成初期解析が1件成功し、失敗・スキップは0件だった。同じジョブのRust DB契約試験と必須 `check` も成功した。この実行は明示入力で有効にした手動ジョブで、後述のアサーションの追加前に実行した。

## 変更Path

- control-planeの `crates/awop-control-plane/tests/initial_analysis_demo_http.rs` — 拒否直後の副作用、Claimと草案の相関、公開草案への認証値・ローカルパスの非混入と、公開Mapの件数・対象を検証する。
- specの `docs/migrations/rust/compatibility-matrix.md` — GitHub実行結果と残る検証差を追記した。

## 検証

- [Workerの差分](./20261207T121921Z-slot-1-attempt-02.md)を、元のテストファイルのハッシュが一致する `52dbf82` の隔離コピーに適用した。検証対象は1ファイル。`cargo fmt --all -- --check` と `git diff --check` は成功した。
- 既存のローカルPostgreSQLで試験専用テンプレートに81件のマイグレーションを適用した。そのテンプレートの異なるコピーで固定Demoと合成Gitを実行した。どちらもRunnerの子テストとControl Planeの親テストが各1件成功し、失敗・スキップは0件。作成した専用DBとロールを削除し、固定Demoの読み取り用チェックアウトに差分がないことを確認した。
- 固定Demoの保存草案は18ノード、合成の草案は19ノード。公開Mapは対象Projectだけが版0から1に進んだ。使用したAnalyzerは署名・公証済みRunner 0.2.5に同梱されたもの。

## Findings

- Worker報告は `partial`。Coordinatorは追加したアサーションを両ケースで確認し、残る旧条件の照合を理由に `changes_requested` として収集した。
- 旧Analyzerのtarget commit、未対応形式と未確定項目は現行の公開Draftに同じ意味で現れるか未確認。DEMOと通常Projectの作成ポリシー差、Runner登録・初期準備の状態遷移には別の検証が必要か確認する。

## Follow-up

- 追加アサーションを含む候補のCI反映と、既存の権限で通常PRの必須検証として選択する経路を確認する。合成回帰の未照合条件を検証した後に、旧CIの対象行を撤去する。
