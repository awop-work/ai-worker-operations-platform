# remaining-runner-guard-sweep-review-20261031 実行Summary

- Task: remaining-runner-guard-sweep-review-20261031
- Worker: slot-2
- Attempt: fb90f617-2e06-464a-a1e1-d838ecbc7331
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-10-31T00:09:17.334Z

## 実行結果

指定された候補を検索し、条件分岐と一部の差分・テストを確認しました。変更済みの Runner production TypeScript 全体と、出力が途中で省略された候補ファイルの全分岐は確認できていません。

## 変更Path

- なし

## 検証

- git status --short、git diff、および対象ファイル・テストの読み取り: 実施。差分と検索結果の一部は出力上限により省略。テスト、ネットワーク接続、ファイル変更は実行していません。

## Findings

- 報告（未検証）: src/runtime/remote-cancel-production-host.ts:2015–2031: Task watch の認可条件に、claim・session の存在、保存済み claim の一致、要求スコープ、Owner、Runner／Session identity、restore generation が一つの OR 式として残っています。現在は state の非同期読取後に左から短絡評価し、いずれかが不一致なら HTTP client 作成前に拒否します。その後の read が成功し Task が含まれる場合だけ current session を再読取して再確認します。変更時に認可対象と session の鮮度確認を同じ式から読み分ける必要があり、条件追加時の確認漏れを招きます。存在、claim／scope、session の検証を順序を保った guard に分けることを提案します。requirements/06-task-assignment.md:37 は現在の Membership、Session、Restore Generation の再確認を要求し、tests/unit/runner-task-watch.test.ts:55 の watch 拒否テストは関連します。ただし後者は認可 callback を差し替えるため、この production guard の個別条件を直接検証していません。
- 報告（未検証）: src/execution/runner-task-ingress-durable.ts:364–367: completionObservation の検証に、processTree と resources の解放、boundary の種類、started、実行 status が一式で残っています。closedCheckpointRecord の読取後、左から短絡評価し、すべて成立した場合だけ observation を保存します。解放証拠の妥当性と結果がその証拠を持てる状態を分けると、checkpoint や resource 解放条件の変更時に検証軸を追いやすくなります。現在の順序と拒否結果を維持してください。tests/integration/awop-04-13-normal-checkpoint.test.ts:164 は未解放 resources のケースに関連し、tests/unit/awop-04-13-normal-checkpoint.test.ts:23 はコピーされた解放証拠だけでは Host checkpoint 権限を得られないことを確認しています。

## Follow-up

- 残りの変更済み production TypeScript と、出力が省略された packaging/release.ts、runner-task-ingress-durable.ts、git-finalizer.ts、cli.ts、main.ts、remote-cancel-production-host.ts、task-workflow-results.ts、installed-vm-task-boundary.ts、finalizer-transport.ts、task-transport-http.ts の未読部分を、分割してレビューしてください。
- 指摘箇所の修正時は、短絡評価、非同期読取、拒否、HTTP 呼出しの順序を維持し、既存テストの保護範囲を確認してください。
