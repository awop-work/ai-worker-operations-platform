# 初期解析Evidenceの判定整理

- SupervisorがContract作成前の初期解析Evidenceを参照できるかの判定を、所有・状態と世代・MapとRepository・版とコミットの確認に分けた。各値の読み取り順と拒否条件を維持した。
- Project、所有形態、Task／Contract、世代、Map、Repository、版、コミットの不一致を追加し、変更前のUnit 14件と変更後の関連Unit 21件が成功した。TypeScript検査、対象ESLint、差分形式検査も成功し、反映後の`src`と`tests`は検証済み候補に一致した。
- 読み取り専用レビューでは具体的な挙動・認可の回帰は見つからなかった。実DBでの現在権限・Map更新・世代変更と保存の競合は未検証であり、最終一括検証で確認する。レビュー報告の正式受入は未完了。
