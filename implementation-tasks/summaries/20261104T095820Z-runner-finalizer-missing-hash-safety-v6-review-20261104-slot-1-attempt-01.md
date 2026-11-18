# runner-finalizer-missing-hash-safety-v6-review-20261104 実行Summary

- Task: runner-finalizer-missing-hash-safety-v6-review-20261104
- Worker: slot-1
- Attempt: 7b1af06c-8f1a-4325-a108-cb2a058a6e0d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T09:58:20.109Z

## 実行結果

読み取り専用レビューで、workflowContent経路がrenameの途中で切れたstatusを受理する指摘を1件確認しました。末尾NULが欠落した出力についての前回指摘は修正されていますが、受け入れ条件はまだ満たしていません。

## 変更Path

- なし

## 検証

- 指定範囲のgit diffとソース・要件・過去Summary・fake testの静的確認: 実施。契約に従いテスト、実Git操作、外部接続は実行していません。

## Findings

- 報告（未検証）: [P1] src/finalizer/process-ports.ts:548 — workflowContent経路はstatusの末尾NULだけを検査し、renameレコードの構造を検査しません。例えば切断された `R  new\0` は旧パスが欠けていても受理され、再観測が同じ出力ならDIRTY snapshotとして返されます。fallback経路のchangedPathsは旧パス欠落を拒否します。workflowContentでも構造検査を行い、同じ切断出力が繰り返された場合にUNKNOWNとなりGit mutationへ進まないfake testを追加することを推奨します。tests/finalizer/git-finalizer.test.ts:715のrename例は末尾NUL自体が欠落し、workflow例は削除だけなので、このケースを検出しません。
- 報告（未検証）: 確認済み: src/finalizer/process-ports.ts:119は空出力を許可し、非空で末尾NULがないstatus、index、diff、treeを拒否します。完全なレコード境界で出力全体が切断された場合は、終端検査だけでは一般に検出できません。
- 報告（未検証）: 確認済み: 直接lstatでパスを辿る処理は対象のprocess-ports.tsにありません。statusとindexの整合性により削除・rename元を除外し、重複パスは再出現としてhashします。hashの失敗や不正値はUNKNOWNとなり、認証失敗は伝播します。
- 報告（未検証）: 確認済み: tests/finalizer/git-finalizer.test.ts:943は削除・renameの固定v3 digestとstaged index・commit treeを接続し、一致および不一致を検査します。staged不一致はgit add後、commit前に停止し、commit tree不一致はcommit後に検出します。
- 報告（未検証）: 未検証: 実Gitのporcelain、rename、copy、再出現、modeとの照合は契約上実行していません。既存のGitおよびworkflowContentの並行path解決・ABA制約は後続課題として残ります。

## Follow-up

- workflowContent経路で不完全なrename statusを拒否し、末尾NULを含む切断例の安全停止をfake testで確認してください。
- 別途許可された環境で実Gitの削除、rename、copy、再出現とmodeを照合してください。
