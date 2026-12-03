# 復旧後の所属確認

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み、実DB検証待ち
- Execution Repository: control-plane

## 実行結果

復旧後に再読込する旧・新Executionと旧・新Leaseで重複していたProject、Task、Claim、Runnerの所属確認を共通化した。各レコード固有のID、Session、世代、状態と期限の確認、比較順と不一致時のrollbackは維持した。

## 変更Path

- `src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts`
- `tests/integration/awop-06-08-resume-priority-execution.test.ts`

## 検証

- 対象Integration Testと依存先を含むTypeScript検査、対象ファイルのLint: 成功。
- 独立レビュー2回で、比較順と短絡動作の回帰は確認されなかった。初回の指摘を受け、各失敗直後と外側Transactionのcommit後に関連データを比較する確認を追加した。
- 対象ファイルと検証コピーの一致、`git diff --check`: 成功。
- 専用Test DBを使う16ケースとrollbackの実行は、最終段階の一括検証に残している。追加したTestの実DB成功は未確認。
