# Validation Result と子Task再計画の条件整理

- 永続化されたValidation CommandのSession、種別、状態、連番を別々に検査し、不要なimportと型を削除した。子Task再計画ではRequestの識別、所有者・承認状態、Restore Generationの確認を分けた。どちらも確認順と拒否時の分類を維持した。
- 不正なCommandの各項目を拒否し、結果を保存しない確認を追加した。変更前後の関連Unit 22件、変更後のTypeScript検査、対象ESLint、差分形式検査が成功した。反映後の`src`と`tests`は検証した候補に一致した。
- 実DBでの確認は最終一括検証に残る。独立レビューの結果は別途確認する。
