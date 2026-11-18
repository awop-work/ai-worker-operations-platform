# Task受領条件の共通化

- Project、Membership、Permission、Task Group、依存、Map、Queue、Runner Bindingと実行枠の共通条件を、受領判定と理由表示の両方で使用するよう整理した。理由の順序、複数理由の表示、古い入力の拒否を維持した。
- 変更前後609パターンを比較し一致。Unit／結合17件、専用DBの受領・権限失効・競合35件、対象型検査、Lint、Architecture境界検査が成功した。
