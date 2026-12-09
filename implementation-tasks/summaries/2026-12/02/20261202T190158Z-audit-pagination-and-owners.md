# 監査履歴のページ送りと依頼者の照合

- Worker: Coordinator
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-02T19:01:58Z

## 実行結果と検証

旧Control Plane 26d9455 の試験用可視性判定を製品検索に接続し、Rust版81a55d6の監査一覧GETと同じローカルDBで比較した。依頼と契約の依頼者が一致した72条件では応答全文が一致した。不一致の合成条件36件中21件で契約草案の表示対象が異なった。旧の通常起動は監査の読取りが未設定。試験行はロールバック済み。

## 変更と引継ぎ

試験条件と根拠を docs/migrations/rust/2026-11-30-parity/audit-pagination-and-owners.tsv と project-read-access.md に記録した。全874ソース中、確定735、残り139件（Control Plane 116、Runner 23）。監査の書込み、業務操作の同時完了、並行追記は別ソースの調査に残る。
