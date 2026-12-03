# Finalizerの依存確認を整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。実Git確認は横断検証時に実施する。
- Execution Repository: runner

## 変更

Finalizerが必要とするJournal、Worktree、Git、GitHubの操作を、各依存の役割ごとに確認する形に整理した。いずれかの操作が欠けた場合は、従来どおり後続の依存を使用せず停止する。

## 検証

- 各操作の欠損、null、getterの例外と、依存情報の参照順を変更前後で比較した。
- Finalizer構成と関連処理の対象テスト28件、Runnerの型検査と差分検査が成功した。反映先は検証した内容と一致した。
