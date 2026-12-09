# AWOP-05-09-C2 入れ子と別名のサブモジュールを照合

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T03:51:06Z

## 実行結果

移植元 `runner@84ab9b8` のWorktree観測と、現行 `runner@1699715` の作業ツリーを照合した。標準のGit操作で作成したクリーンな入れ子と、配置パスと異なる名前を付けたサブモジュールで、現行Rustの前提に合わない構成を再現した。

## 変更Path

- 実装変更なし。

## 検証

- Git 2.54による一時linked Worktreeの合成試験で3条件を確認した。別名の場合はメタデータが配置パス由来のディレクトリに作られない。再帰初期化後は、子のindexにGitlinkがあり、親のporcelain statusは空になる。末端の追跡ファイルを変更すると、親のstatusにサブモジュールが現れ、旧観測が使う `git hash-object --no-filters` はディレクトリのハッシュ化に失敗する。
- 既存プロジェクトのWorktreeとindexは変更していない。一時データは試験終了時に削除した。
- 追加の合成試験では、`git config --blob HEAD:.gitmodules --no-includes --null` でコミット済みの配置と設定名を取得できた。作業ツリーの `.gitmodules` を書き換えても取得結果は変わらない。サブモジュールの `core.worktree` は、所有するGitメタデータから対象の作業パスに解決された。

## Findings

- 旧版 `src/repository/task-worktree-git.ts` の174–195行、228–237行は、親のstatusとindexからWorktreeダイジェストを作る。現行 `crates/awop-runner/src/repository/system_worktree.rs` の537–564行、601–612行は、名前とパスが異なる標準配置と、子indexにGitlinkを持つ構成を拒否する。Specialistの静的調査を移植計画の固定版に当て直し、Gitの配置とコマンド出力を確認した。
- レビューの修正要否は8件ともJevの閾値未満だった。指摘2・3は `REQUIRED_FIX` で、実Gitの再現と現行コードからCoordinatorも修正対象と判断した。指摘1・8の `UNRESOLVED` は旧版の観測経路と比較版の根拠、指摘7の `UNRESOLVED` は追加試験の範囲に関するもの。指摘4–6の `NO_FIX` は既存の安全境界、汚れの拒否、実装の方針に関するものとして扱う。[Specialistの報告](../../../2026-12/05/20261205T034611Z-review-runner-r4-remaining-worktree-variants-slot-1-attempt-01.md)

## Follow-up

- 実装と復旧試験は同じTicketで2条件をまとめて進める。Gitメタデータの所有境界と汚れや改変の検出を維持する。署名済み配布版は未検証。
- Workerの8回目は既存試験18件が成功した。別名と配置の紐付けを確立できず、対象2条件の変更は入っていない。[Workerの報告](20261205T035707Z-slot-1-attempt-08.md)
