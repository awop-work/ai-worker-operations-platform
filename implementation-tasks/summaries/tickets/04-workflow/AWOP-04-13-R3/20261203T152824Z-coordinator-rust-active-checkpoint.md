# AWOP-04-13-R3 実行中の通常Checkpoint

- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T15:28:24Z

## 実行結果

認証済み停止命令を、元の命令、プロジェクト、リポジトリ、実行、Session、復元世代と保護Journalに照合する。既存の監督機構で正規の実行開始を観測できる場合に、作業ツリーと履歴を保存して同じ実行の停止を要求する。資源解放と元命令の永続結果を確認してから、先に保存した内容の受領証を作る。元命令が保存時に実行中だったことは、同一命令の識別情報を使って再送・再接続時に照合する。

## 検証

- Runner `1699715` の作業ツリーで全ライブラリ試験273件成功、0件失敗、3件ignore。 `git diff --check` 成功。
- 起動済み命令の保存、停止結果がない時点での発行拒否、停止結果の保存後の受領証生成、同じ内容の再送、新SessionでのJournalとGit照合を既存のローカル試験で確認した。試験では保護Journalに停止結果を作成し、実ゲストは起動していない。

## Follow-up

- 正規配布の通常Workflow実行ホストを接続し、実行中の命令に対する停止からControl PlaneのDB保存・再開までを確認する。
- Control Planeの同期処理と永続キューの両方が受領証保存を呼ぶことはソースで確認済み。C3の同ID別内容Conflictと、正規結果API・実PostgreSQLの結合検証が残る。
