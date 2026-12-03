# Task Groupの作成入口と入力エラーを整理

- ProductionのTask Group作成を、実際の呼び出し元で使われる`create`と`project`／`taskPlan`／`contractVersion`へ統一し、未使用のメソッド・入力・設定・型の別名を削除した。Project境界、server-owned sourceの検証、Transaction内の作成処理は維持した。
- Group全体の不正入力はTransaction開始前に通常の`Error`で拒否し、使用元のない独自エラー生成・判定を削除した。旧内部エラーの`code`／`field`は廃止し、子Taskごとの拒否結果の理由コードやAssignee・rollbackは維持した。
- 対象のUnit 47件、対象型検査、ESLint、差分チェックが成功。旧エラー生成の検査を、不正なGroup入力でTransactionが開始されない確認へ置き換えた。実DB等の横断検証は最後にまとめて行う。
- 検証済みSourceのSHA-256：Group受領 `b51ac384ce5a6d31ba1e08bbf06a45e13758ea3247403164565698e66c77bcda`、Group作成 `1b399549039666110a710b32207d9b61f8e75180ded5ef26ec8b2c2a3cbc1077`。

続けて子TaskのEligibility拒否に使っていた独自エラーも削除した。確認済みAssigneeと理由を既存の受領処理内で保持し、Claim側の既存拒否と再送照合へ渡す。理由の再利用防止を含む関連Unit 64件、対象型検査・ESLint・差分チェックが成功。実DBでの競合／再送確認は最終検証に残る。変更後のGroup受領Source SHA-256：`9b49f74662cf287bb354ab66ca7f45324476c34bdb15dddda9a0e0dd8f972934`。
