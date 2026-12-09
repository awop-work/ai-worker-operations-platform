# ProjectとRepositoryを同時に登録する内部処理

- Task: AWOP-02-09-R1
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v21`
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:06:22Z

## 実行結果

旧TypeScriptにあった任意のRepositoryを伴う内部Project作成を、Rustの同じトランザクションへ移した。Project、初期設定、管理者Membership、Map Root、Repositoryと `REPOSITORY_REGISTERED` の監査を同時に保存する。既存ProjectへのRepository登録と、正規化済みIDの一意性検査および監査書き込みを共有する。

公開のProject作成は新旧とも名前だけを受け付ける。内部処理では、旧版のProject作成が所有権処理に再度渡していた非標準ポート付きの識別子を同じ保存キーへ変換する。

## 変更Path

- `crates/awop-control-plane/src/browser_project_create.rs`
- `crates/awop-control-plane/src/browser_repository_register.rs`
- `crates/awop-control-plane/src/browser_project_repository_test.rs`
- `crates/awop-control-plane/src/browser_repository_ownership_test.rs`
- `.github/workflows/ci.yml`

## 検証

- 一つの専用PostgreSQLで、ProjectとRepositoryの同時保存・所有競合・監査失敗時の全体ロールバックをまとめた `project_with_repository` が成功。ポート付き入力と旧版の保存キーを同じRepositoryとして扱うことを確認した。
- ブランチ確認後、保存前に復元世代が進む場合、登録が拒否され、既存のRepositoryと監査が変わらなかった。同じコードで、登録競合・既存Repositoryの移動履歴を検証する従来のRust試験も成功した。
- 関連3件は失敗・スキップ0件。Rustのフォーマット、コンパイル、Clippy、候補パッチ適用と逆方向の照合、CIのYAML解析が成功。

## Findings

- Workerは内部処理と試験の候補を提出した。Coordinatorが旧版のポート付き識別子の保存動作、テスト用Sessionの作成、世代変更との競合検証を補って、統合候補で確認した。 [Worker報告](20261208T125441Z-slot-1-attempt-01.md)
- 旧内部経路には世代不一致を示す拒否監査がある。現行Rustの公開経路は保存前に古いSessionを拒否するため、Repositoryと所有権監査は変わらない。現行要件で必要な世代不一致更新の拒否と、登録・解除・移動の所有権監査は個別に確認した。 [未照合条件のレビュー](../../../2026-12/08/20261208T124349Z-review-g2-ownership-demo-unmatched-conditions-slot-1-attempt-01.md)

## Follow-up

- 旧Repository所有権を加えた旧CIの撤去候補は計10件。G1の受入と統合版のRust必須CI成功を確認してから撤去を判断する。
