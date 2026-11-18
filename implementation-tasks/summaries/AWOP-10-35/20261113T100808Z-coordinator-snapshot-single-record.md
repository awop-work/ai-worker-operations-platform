# Snapshot の重複入口と参照整理

Snapshot Repository の同一データに対する重複フィールドと転送専用の activate を削除し、利用側を create と snapshot へ統一した。Finalizer は Snapshot の識別子と検証結果を同じ参照から読む。異なる別名を渡されても採用しない。

関連テスト168件、型検査、ESLint、差分の空白検査が成功。実 DB・実 Git・ブラウザの確認は後続の全体検証で行う。
