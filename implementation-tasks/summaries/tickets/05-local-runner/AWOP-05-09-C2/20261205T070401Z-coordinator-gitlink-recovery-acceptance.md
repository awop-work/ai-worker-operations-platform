# AWOP-05-09-C2 入れ子と設定名の異なるGitlinkの復旧

- Worker: coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T07:04:01Z

## 実行結果

入れ子と設定名がパスと異なる初期化済みサブモジュールの復旧を受け入れた。別名はコミット済みの `.gitmodules` で一意に特定し、親の管理下にあるメタデータと作業ディレクトリ双方の参照を照合する。従来の既定位置にある1階層のGitlinkは、設定ファイルがコミットにない場合も所有関係と作業状態を照合して復旧できる。[Workerの報告](20261205T070338Z-slot-2-attempt-10.md)

## 変更Path

- `crates/awop-runner/src/repository/system_worktree.rs`

## 検証

- WorkerのRepositoryと受領・再開の関連試験19件、変更ファイルの整形、差分検査が成功した。
- 現行の復旧処理（`bf0f199e`）を実Git 2.54.0で再確認した。通常の1階層、設定ファイルなし、別名、別名を持つ入れ子の4構成で、旧方式のダイジェストと一致し再照合も成功した。すべてのindexとHEADを保持した。
- 試験では入れ子のファイル、index、HEAD、設定、参照先の変更を拒否した。入れ子の観測は8階層まで。

## Findings

- 最初の修正は設定ファイルのない既定配置を拒否した。旧実装が受け入れたケースを合成Gitで再現し、既定位置の所有関係を照合する経路を修正した。

## Follow-up

署名済みの配布版とStagingでの受け入れは未実施。
