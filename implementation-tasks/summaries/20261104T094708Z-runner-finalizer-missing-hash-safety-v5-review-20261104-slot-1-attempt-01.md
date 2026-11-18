# runner-finalizer-missing-hash-safety-v5-review-20261104 実行Summary

- Task: runner-finalizer-missing-hash-safety-v5-review-20261104
- Worker: slot-1
- Attempt: a9ac6934-13ef-4dc8-8f7e-728e3682aa99
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T09:47:08.662Z

## 実行結果

読み取り専用レビューで、安全停止に関する指摘を1件確認しました。削除・renameのfake testはdigest照合を検証していますが、実Gitの出力との照合は未実施です。

## 変更Path

- なし

## 検証

- git diff HEAD -- src/finalizer/process-ports.ts; git show HEAD:src/finalizer/process-ports.ts: 現行実装とHEADを静的に比較。直接lstatで辿る処理は現行差分に存在しません。
- 指定された要件、Ticket、前回Summary、ソース、fake testの静的確認: テスト、実Git操作、外部接続は契約に従い実行していません。

## Findings

- 報告（未検証）: [P1] src/finalizer/process-ports.ts:119–126、139–162 — NUL終端のない不正な `-z` 出力を受理します。例えば ` D tracked` が途中で切れた成功出力でも、同じ不正出力が再観測され、indexにtrackedがあれば削除と判断してhash対象から除外します。今回の方式はstatusを不在の根拠にするため、誤ったdigestを確定し得ます。非空のNUL区切り出力には末尾NULを必須とし、切断された削除・rename・index出力がUNKNOWNとなりmutationへ進まないテストを推奨します。既存の `bad` を返すテストはこの形を検査していません。
- 報告（未検証）: 観測事実: 未staged削除はindexに存在すること、staged削除とstaged rename元はindexに存在しないことを確認します。重複パスは不在扱いを解除し、再出現したuntracked pathはhashします。認証失敗は伝播し、その他のhash失敗や不正hashはUNKNOWNになり、従来の失敗をMISSINGとみなす経路は除去されています。新たな長い混合条件は対象差分で確認されませんでした。
- 報告（未検証）: 観測事実: tests/finalizer/git-finalizer.test.ts:901–945 は削除とstaged renameについて固定v3 digest、staged tree、commit treeの一致と不一致を検査します。staged不一致ではcommit前に停止しますが、git addは既に実行されています。commit tree不一致はcommit後に検出されるため、commit自体の前に停止する保証ではありません。
- 報告（未検証）: 未解決: fakeには認証、不正hash、予期しない失敗、status変更、再出現、copyのケースがありますが、実Gitのporcelain、index、mode出力との照合は行っていません。特に実際のrename・copyと削除後の再出現を、許可された別の検証で確認する必要があります。
- 報告（未検証）: 既存の制約: src/finalizer/task-worktree-binding.ts:92–99 の通常bindingはworkflowContent観測を使用するため、今回のfallback fake testだけでは通常経路を実証しません。また、再観測は原子的snapshotやABA保護を保証せず、既存のGitおよびworkflowContentの並行変更上の制約は残ります。

## Follow-up

- 不正なNUL終端を安全停止させる修正と否定系テストを確認してください。
- 別途許可された検証環境で実Gitの削除、rename、copy、再出現とmodeを照合してください。
