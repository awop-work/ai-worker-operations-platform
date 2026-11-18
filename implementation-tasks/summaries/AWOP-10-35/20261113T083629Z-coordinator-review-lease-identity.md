# Specification Review と Lease の識別情報整理

- Specification Review の Runner 所有者、現行 Session、Request、比較契約、Map の判定をそれぞれ整理し、重複レビューの照合を読みやすくした。未使用の中継関数も削除した。
- 復旧時の Lease 識別情報の検査を整理した。認可拒否、stale 判定、DB 読み取り順は維持する。
- 型検査と ESLint、関連テスト48件が成功。旧実装との比較で Review 2,304 通り、重複識別と Lease の有効・無効を確認した。`git diff --check` も成功。
- 実 DB・ブラウザなどの最終検証は、残る変更後にまとめて行う。
