# Task受領時のRunner判定

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 実装・局所検証済み
- Execution Repository: control-plane

## 変更

Task受領時にRunnerを確認する長い条件式を、同一Runnerの照合、OwnerとSession、Repository Binding、Adapterと実行枠の判断に整理した。照合項目と短絡順序は変更していない。版ごとの拒否理由は、受領制御にも使われるため、読み取り順が変わる候補を反映していない。

## 検証

隔離環境で受領判定、理由、Child Task受領、失敗時のロールバックと再試行に関する49件が成功した。Runnerが利用不能な場合に後続Bindingの値を読まないことも確認した。製品・テストのTypeScript検査、対象Lint、適用後の内容一致、差分の空白チェックが成功した。実DBの競合検証は最終段階に行う。
