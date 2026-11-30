# test-audit-runner-checkpoint-followup 実行Summary

- Task: test-audit-runner-checkpoint-followup
- Worker: slot-3
- Attempt: ef516830-c4cb-4a95-bcf7-7f6986c71f84
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T06:17:14.380Z

## 実行結果

静的監査。5種類の生成ケースと独立した2件を確認した。expired、wrong-runner、session-changeは目的のguardを外しても別の拒否により成功し得る。分類は暫定A 2件、U 5件。指定されたA–F最適化計画の正式な定義は許可読取範囲内では確認できず、baseline commitも独立検証していないためpartialとする。テスト実行・編集なし。

## 変更Path

- なし

## 検証

- 静的読取・検索のみ: 実施。テスト、mutation、ビルド、外部接続は未実行。開始時のgit状態表示はceec19cだが完全commitおよび調査中のファイル状態は独立検証していない。

## Findings

- 報告（未検証）: 共通経路: tests/unit/awop-04-13-host-checkpoint.test.ts:14-27は5ケースを登録し、例外の種類・message・呼び出し位置を指定せず、store.read()がnullであることだけを追加確認する。createは保存を行わず、候補作成だけなので、後段のどの失敗でも未保存が成立する（src/runtime/task-checkpoint-host.ts:427-460）。fixtureはresolveWorktreeを常にnullとし、lifecycleにもworktreeを登録しない（unit:19-21）。
- 報告（未検証）: task-json — 暫定A: Task由来の未発行オブジェクトをsaveへ直接渡す。WeakMapのcandidate不在で直ちに拒否される（unit:23-24、src/runtime/task-checkpoint-host.ts:260-263,549-553）。candidate不在guardを除去するとcandidate.contextへのアクセスで例外になり、やはりassert.rejectsが通り得るため、このテスト単独では当該guardの欠落を検出できない。ただし未発行入力の拒否という観測自体は固有の安全境界。integration:95-96は発行済みinputのJSONコピーを別Hostに渡すため、入力と発行主体が異なり同一の置換ではない。
- 報告（未検証）: missing-worktree — 暫定A: 有効期限・runner・sessionを通過し、nullをresolve後、assertCurrent(context, null)の境界検証で拒否（unit:20-26、src/runtime/task-checkpoint-host.ts:264-275,428-432、src/repository/task-worktree-lifecycle.ts:98-117）。この最初の境界検証だけを除いても、inspect内で再度同じ検証が行われ拒否され得る（host:293-296）ので単一guard欠落の検出にはならない。欠損境界での拒否という入力・観測に一致する具体的代替は確認できなかった。
- 報告（未検証）: expired — U: deadlineAt=0が最初のassertCurrentの期限guardで拒否される（unit:14,26、host:264-268,428-430）。期限guardだけを除去するとnull worktree検証で拒否され、テストは通り得る（host:270-275,430-431）。仮にworktreeを有効にしてもobserveGitに別の期限拒否がある（host:101-107）。期限到達の識別可能な観測と、他条件が有効なfixtureによる改善が必要。同一入力・観測・故障に一致する置換は確認できない。
- 報告（未検証）: wrong-runner — U: runnerIdをother-runnerに変更し、最初のassertCurrentでhost runnerとの不一致により拒否（unit:20,26、host:269,428-430）。runnerId比較を外してもnull worktree検証が拒否する（host:271-275,430-431）。有効worktreeでもlifecycle recordとのrunner照合が別に存在する（host:277-290）。runner guard欠落を検出するには後続の別拒否に依存しない観測が必要。代替の同等テストは確認できない。
- 報告（未検証）: session-change — U: sessionId自体は変更されず、fixtureのassertCurrent callbackが初回から'session changed'をthrowする（unit:14,20-21,26）。hostのoptions.assertCurrent呼び出しを除いてもnull worktree検証により拒否されるため成功し得る（host:269-275,428-431）。integration:56-75は有効な実worktreeでjournal.list時にcurrentをfalseへ変え、次のinspectで特定messageを検証する。こちらは途中のsession変化を検出できるが、初回から失効する入力と同一ではなく、厳密な置換とは判定しない。
- 報告（未検証）: Git worker failure — 暫定A: unit:35-60はissued fixtureと不正な実Git状態を使い、独立workerのexit code 1、createの固定message、save未呼出を検証する。fixtureはfake Gitでディレクトリを作るが実Git repositoryを生成しない（tests/unit/issued-worktree-fixture.ts:10-32）。別のworker失敗も同じmessageとなるため原因の厳密な識別まではしない。入力・観測・faultが等価な具体的置換は確認できない。
- 報告（未検証）: Git worker timeout — U: unit:63-70はfake timerを進め同じ汎用Git observation failed messageを確認するが、実worker error/exitとtimeoutはいずれも同じfinish(..., true)へ流れる（host:108-126）。不正な実Git fixtureによるworker失敗がtimeoutを代替し得るため、タイマー経路とterminateを独立して検証しない。worker終了前の決定的なブロックやtimeout固有観測が必要。等価な置換は未確認。
- 報告（未検証）: 要件: requirements/05-local-runner.md:98,108-119は期限内のCheckpoint／停止と同一Runner上での照合を要求し、requirements/03-request-contract.md:58-60は旧Execution更新の拒否を定める。implementation-tasks/04-workflow/tickets/AWOP-04-13-R2-host-checkpoint-receipt.md:29-36,44-47はTask出力の偽造拒否、期限維持、未保存を成功にしないことを要求する。
- 報告（未検証）: CI選択は実行結果と別: runner/package.json:15-16,21-23およびtsconfig.test.json:3-8からunitとintegrationをそれぞれ収集し、runner/.github/workflows/ci.yml:72-87が両方を実行する設定。静的設定の確認のみであり、実際のCI成功・skip・所要時間は未確認。
- 報告（未検証）: 分類の根拠: implementation-tasks/summaries/2026-11/18/20261118T133809Z-coordinator-test-suite-classification.md:11-14はA保持、B重複、C過剰詳細、D実行経路・条件、E高コスト、F旧経路の概要を示す。一方、正式な計画・詳細なU判定基準は指定scope内で確認できないため、Aは暫定保持、Uは独立検出または分類要件が未確定という保守的な監査判定。B/C/D/E/Fへの断定や削除提案はしない。

## Follow-up

- A–FとUの正式な最適化計画を読取可能な範囲で提示し、分類の厳密な再判定を可能にする。
- baseline ceec19caf5a86c11c8bd5c9709473338aa5586aeと調査時の実ファイルが一致する証拠を提示する。
