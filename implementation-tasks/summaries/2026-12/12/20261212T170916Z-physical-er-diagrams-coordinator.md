# 詳細設計書の物理ER図

- Worker `coordinator`
- Attempt 手動記録（20261212T170916Z）
- Outcome `completed`
- Execution Repository `spec`
- Updated At 2026-12-12T17:09:16Z

## 実行結果

依頼と受領の概要図2枚を、11テーブルの物理ER図4枚に差し替えた。主キー、外部キー、主要列の型、NULL可否と両端の多重度を表示した。待つ側と先行側が同じチケット表を参照する2本の外部キーを区別した。

## 変更Path

- `detailed-design/diagrams/` の `contract-er.svg`、`plan-er.svg`、`claim-er.svg`、`reservation-er.svg`
- `detailed-design/database/README.md` と `detailed-design/awop-detailed-design-release-2.html`、`detailed-design/awop-detailed-design-release-2.pdf`
- `README.md` と `detailed-design/README.md` の目次・ページ数

## 検証

- Control Plane `82266bea7c` の `prisma/migrations` 81件を参照。図内の複合外部キー16本、図外の参照33本と表示した82列を照合した。作図・検査用の一時コードは `tsc --noEmit` を通過した。
- Markdown 9ファイルの内部リンク503件、`git diff --check` と未追跡のテキストファイルの空白検査を通過した。
- 外部通信を遮断したChromiumで目次、本文検索、拡大、モバイル表示を確認した。PDF全33ページを描画し、図の配置、ページ番号、内部リンク103件と、HTMLから印刷した本文の一致を確認した。

## Findings

DB章の8ページから9〜12ページの各図と13ページの参照表を開ける。図は依頼から実行までの範囲を扱う。全84テーブルの列は既存の付録を参照できる。稼働中のDBには接続していない。

## Follow-up

ローカルの詳細設計書に反映した。コミット、Push、PRの変更は行っていない。
