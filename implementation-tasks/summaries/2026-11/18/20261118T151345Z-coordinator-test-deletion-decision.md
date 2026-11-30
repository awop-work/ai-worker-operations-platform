# AWOP テストファイルの削除可否

- Worker `coordinator`
- Attempt 手動調査
- Outcome `completed`
- Execution Repository `spec`
- Updated At `2026-11-18T15:13:45Z`

## 実行結果

初回分類のA以外294本について、削除後に失う検証の影響を確認し、6本を削除可、288本を残すと判定した。残すうち8本は入口または必要なケースの移設後にファイルを削除できる。[前回の判定](./20261118T145356Z-coordinator-test-retention-evidence.md)で保持とした5本を削除可に変更した。

## 変更Path

- [削除判定台帳](../../../../docs/audits/2026-11-18/test-retention-decisions.md)

## 検証

- 固定mainのコピーからControl Planeの関連9ファイルを実行し、73件成功・失敗0・Skip 0。
- 隔離PostgreSQLで現行Migrationを適用し、DB基盤・Version Guard・GitHub Identityの5件が成功・失敗0・Skip 0。隔離DBだけで一意索引を除くとGitHub Identityが索引欠落を検出した。隔離コンテナは終了時に破棄した。
- 5リポジトリの対象コミット、台帳294行と削除6行、削除時に変更する参照、`git diff --check`を確認した。

## Findings

- 追加の削除可は、模擬Audit保存、D2統合確認の組合せ、Remote CancelのGit Fixture、生SQLのDB基盤、合成負荷計測用のID生成。残存テストと失う検証は台帳に記録した。
- Runnerのヘルプ起動時の警告抑止と、Control Plane別ビルドからのロードは正式チケットの受入条件に明記されているため残す。前回の実DBで判明したFinalizer拒否コードと旧スキーマ一覧の失敗も台帳に保持した。

## Follow-up

今回の対象は判定。実削除時は削除と同じ差分で不要になる手順・コンパイル・手動CI参照を整理し、移設対象は代替を有効にしてから削除する。
