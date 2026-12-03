# verify-runner-git-listings-dec02 実行Summary

- Task: verify-runner-git-listings-dec02
- Worker: slot-1
- Attempt: e06bcc89-cf19-40ed-b413-7453bae98f7c
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T09:21:22.114Z

## 実行結果

合成 Git 一覧311件について、固定版の両パーサの受理・拒否と受理時の照合結果は一致し、不一致は0件だった。両版とも受理165件、拒否146件。以前の実 Git 作業ツリー16条件は再実行していない。

## 変更Path

- なし

## 検証

- node [local path omitted] 成功。311件、fingerprint 2f074d98ea72cf6ad5ae04e968319fdd9bebdae186c1d7eb9e48043ac85b01f8、differences は空。分類別の両版受理／両版拒否／不一致は、状態行の順序 141／130／0、HEADの形式 4／5／0、ブランチとタスクの対応 5／4／0、複数作業ツリー 6／2／0、記載パス 3／2／0、一覧の長さ 6／3／0。
- git grep -n validate_listed_worktree f25d5bc -- crates/awop-runner/src/repository/git.rs: 成功。固定版 f25d5bc の312行に validate_listed_worktree を確認した。

## Findings

- 報告（未検証）: 受理時に比較した path、head、branch、detached、bare、選択結果、タスク接頭辞に差はなかった。原典の src/repository/task-worktree-git.ts と固定版 f25d5bc の crates/awop-runner/src/repository/git.rs は、一覧項目としてこれらの Git 状態を扱う。
- 報告（未検証）: 両実装の一覧項目検証は、期待する path と branch の一致を要求し、detached または bare を拒否する。head は一覧の解析時に必須のオブジェクト ID として検証され、項目選択の検証では比較されない。Rust 固定版のタスク分岐判定は awop/task/{token}- を接頭辞として照合する。
- 報告（未検証）: この結果は合成一覧の解釈に限る。参照した移行文書に記載された、旧 Runner が作成した追跡ファイル変更済み作業ツリーの Rust Runner による再利用・復旧の不一致を解消または再検証したものではない。
- 報告（未検証）: 既存の未コミット変更を保持し、ファイルや作業ツリーの作成・変更、外部接続は行っていない。

## Follow-up

- なし
