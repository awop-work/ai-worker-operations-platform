# Map承認の送信型互換修正案

- Worker: coordinator
- Outcome: candidate verified; not applied
- Execution Repository: web、protocol
- Updated At: 2026-11-17T04:51:39Z

## 修正案

- C9の正式Ticketに従い、exportする送信型の差し戻し項目を以前の任意項目へ戻す。検証成功後の内部Payloadは選択肢ごとの型を維持する。
- 既定Adapterに、差し戻し項目の不足を外部送信前に拒否する元の検査順とエラーを戻す。通常の送信、最新状態の照合、認可、画面操作、Protocolは変更しない。
- 関連する既存テストに、従来の型入力、各項目の不足時に送信しないこと、後続項目を先に読まないことを追加した。既存のcallbackテストは任意項目を明示的に確認し、元の期待値を維持した。

## 検証

- 同一の旧来の `RETURN` 型入力は基準版で型検査成功、現行版で4項目不足の型エラー、修正案で成功した。
- 現行型と追加テストの組み合わせは型検査で失敗した。型だけを戻した途中案でも、不足入力をAdapterが送信前に拒否しないため新テストが失敗した。境界検査を加えた修正案では関連logic／renderテスト90件すべて成功し、fail／skip／cancel／todo 0。
- 隔離コピーでproduction、NodeNext test、render testの型検査と変更対象のLintが成功した。元のWeb入力と修正案を、3変更ファイルを除いて比較すると全て一致し、差分のwhitespace検査も成功した。
- 修正案のlogic、component、render testのSHA-256は順に `0c4c6446693104b9df7462c6a88081786c63a7d1dcffb16fd7378779d3760b5b`、`5c2c9799caa51f803a9aa73ecf994ca51445d28e7559242aafe5dbe517da1b9f`、`4c1697db560ac72a239fef15119533b20f0a391c43632c173d6d8877e5d1e90a`。

## 留保

- 実Repositoryには未反映。Nodeの画面テストは実ブラウザのfocusやhydrationを証明しない。新しい外部依存、DB接続、外部サービス接続、Git履歴変更は行っていない。
