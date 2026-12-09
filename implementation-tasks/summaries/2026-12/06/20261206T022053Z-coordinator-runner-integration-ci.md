# Runnerの結合試験の実行記録

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-06T02:20:53Z

## 実行結果

Runner PR #70で失敗した結果再送、VM Hostの合成設定、CPU制限計測を局所実行した。シミュレーション用のSwiftモジュールキャッシュを同じCI内で共有し、Hostのコンパイル上限を延ばした。検証ワークフローから起動する既存の試験プロセスは終了コードだけを返す入力にした。2種類のCLIを通る通知試験では、実CPU制限を一度計測して共有した。修正を `6c62899ab9792e64544d2ccd616b10608d777e99` としてPRに反映した。

## 変更Path

- `.github/workflows/ci.yml`
- `tests/integration/awop-04-13-runner-workflow.test.ts`
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`
- `tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts`

## 検証

- `tsc -p tsconfig.test.json` 成功。
- `node --test --test-concurrency=1 --test-name-pattern=…` の関連6ケースが成功。再送の成功・失敗、Guestを起動しないVM設定の3件、両CLIの通知を確認した。
- `git diff --check` 成功。公証に使用した `3f7d6666217a3683dcd56419f53f4327308401bd` との差分はCIとテストの4ファイルのみ。

## Findings

- CIのVM設定3件は、同じ90秒のコンパイルのタイムアウトを再利用して失敗した。旧設定の局所実行でも再現した。
- 結果再送の失敗は、負荷が高いときに次の検証プロセスが開始済みのまま1秒で時間切れになることで再現した。実行時間制限を変更せず試験入力を簡素化した。
- 成功した局所試験は実機にインストールしたRunnerのStaging受入を含まない。

## Follow-up

- 最新PR CIが成功したことを確認し、マージ後のソースと公証済み配布物を照合する。
