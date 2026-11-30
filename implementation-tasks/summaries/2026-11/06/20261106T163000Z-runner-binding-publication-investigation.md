# Runner WorktreeとBindingの照合調査

- Worker: Coordinator
- Attempt: 現行ソースの隔離調査
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-06T16:30:00Z

## 実行結果

別Taskの発行済みWorktree権限を渡した場合の、Binding公開と実行境界の順序を調べた。製品コードは変更していない。

## 変更Path

- なし。

## 検証

- 現行の製品ソースと一致する隔離コピーでテスト型検査と調査用テスト2件が成功。偽のGit・認証済みTransport・OS境界とメモリ内Storeを使い、外部サービスへ接続せず、プロセスを開始していない。

## Findings

- 対象Taskと別Taskの正規発行済み権限を組み合わせると、Binding Producerは対象Task側のRepository Bindingを1件公開した。その後の実行境界はTask不一致として拒否し、プロセスは開始されなかった。
- Producerと実行境界を順に直接呼ぶ調査に加え、現行のIngress・Producer・実行境界をつないだ調査でも同じ順序を再現した。入力Resolverはテスト用に置き換えている。通常のproduction resolverは対象Taskから権限を取得するため、外部入力だけでこの組合せに到達できるとは確認していない。
- `runner-worktree-boundary-outcomes-20261105` の受入条件2は、拒否・不確実な権限についてBinding公開を行わないことを含む。該当性は指摘・要件と合わせて判断する。

## Follow-up

- 元の指摘と受入条件に、この調査結果を追加して判定する。通常の処理への到達可能性と、既存の挙動を変更する必要性は分けて扱う。
