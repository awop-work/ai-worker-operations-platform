# Supervisor Impact Draftの失敗結果

- 入力・結果・Map Versionの拒否を明示的な結果で返し、ErrorとWeakMapを使った独自の失敗分類を除去した。呼び出し元は従来の拒否理由を維持し、保存処理では標準の `Error` で処理を中断する。
- 正常なDraft、不正なNode、Project／Scope不一致、古いMap Version、未知の例外について変更前後の判定と入力読取順を比較した。不正なNodeでは保存が呼ばれないことも確認した。
- 対象の型検査、Lint、関連ユニットテスト73件と追加確認、差分の形式検査が成功した。実DBと実Gitを使う統合検証は横断確認時にまとめて行う。
