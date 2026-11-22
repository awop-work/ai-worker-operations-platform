# test-audit-runner-checkpoint-followup 実行Summary

- Task: test-audit-runner-checkpoint-followup
- Worker: slot-2
- Attempt: 852953d6-86f8-4c72-804a-5df1a1183d65
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T06:21:04.639Z

## 実行結果

静的監査で生成5ケースと独立2テストを分類した。expired・wrong-runner・session-changeは対象guardを除いてもnull Worktreeで拒否されるためD。timeoutも別のworker失敗で同じ観測を得られるためD。分類はテストが検出する振る舞いについての判断であり、要件や実装guardの削除提案ではない。テスト・mutationは実行していない。

## 変更Path

- なし

## 検証

- 静的なファイル読取・検索: 実施。baseline ceec19caf5a86c11c8bd5c9709473338aa5586aeと対象scopeのclean状態はCoordinatorの提示済み証拠を採用し、独立検証していない。
- テスト・ビルド・mutation・外部接続: 契約により未実行。上記の欠落guard時の挙動はソースからの静的推論。

## Findings

- 報告（未検証）: 共通の証拠: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:14-27は5値を生成し、拒否理由を指定しないassert.rejectsと空storeだけを確認する。task-json以外はcreateだけでsaveを呼ばず、runner/src/runtime/task-checkpoint-host.ts:427-460も候補生成だけなのでstore=nullは保存抑止の独立した証拠ではない。通常contextは期限が現在+10秒、runner一致、session-checkpointであり、各ケース以外の変更はない。
- 報告（未検証）: task-json — A: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:23-24の未発行オブジェクトをwriter.saveへ渡す認可境界は、Task出力を信頼しない要件spec/implementation-tasks/04-workflow/tickets/AWOP-04-13-R2-host-checkpoint-receipt.md:31-35,44-47に対応。候補WeakMap不在でrunner/src/runtime/task-checkpoint-host.ts:260-263,549-553が拒否する。ただし明示guardだけを除去するとcandidate.context参照でTypeErrorとなり、同テストは通り得る。Aは未発行入力の拒否という観測を保持する判断であり、guard単体のmutation検出を意味しない。specではなくrunner/tests/integration/awop-04-13-host-checkpoint.test.ts:95-96のJSONコピーは発行済みinputのコピーを別Hostへ渡すため、同一入力ではなくBの置換にできない。
- 報告（未検証）: missing-worktree — A: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:19-26では期限・runner・callbackを通りresolveWorktreeがnullを返す。runner/src/runtime/task-checkpoint-host.ts:428-432,264-275とrunner/src/repository/task-worktree-lifecycle.ts:98-117でnullが発行済み境界として拒否される。欠損Worktreeの安全な拒否という入力・結果は独自に意味がある。ただし最初のworktree付きassertCurrent呼出だけを除いてもinspect内の再検証で拒否される（host:293-296）ため、単一検査箇所の欠落を確実には検出しない。厳密に等価な代替は確認できない。
- 報告（未検証）: expired — D: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:26はdeadlineAt=0を指定し、runner/src/runtime/task-checkpoint-host.ts:264-268,428-430の期限判定が先に拒否する。その期限比較を除いてもresolveWorktree=null後にhost:270-275の境界検証が拒否するため、期限guard不在でもテストが通る。仮に有効Worktreeを用いてもhost:101-107の期限検査に隠され得る。期限自体はspec/requirements/05-local-runner.md:94-98とR2 ticket:34-35に必要であり、異常値以外を正常化し、期限固有の観測で試験を修正するのが妥当。
- 報告（未検証）: wrong-runner — D: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:20,26はhost runner-checkpointに対しother-runnerを入力する。runner/src/runtime/task-checkpoint-host.ts:269が最初に拒否するが、この比較がなくてもnull Worktreeはhost:270-275で拒否される。有効Worktreeでもhost:277-290に別のrecord.runnerId照合があるため、対象faultを隔離する必要がある。同じRunnerとWorktreeの照合はspec/requirements/05-local-runner.md:108-121に関係する。
- 報告（未検証）: session-change — D: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:14,20-21,26ではsessionIdは変化せず、assertCurrent callbackが最初から'session changed'をthrowする。runner/src/runtime/task-checkpoint-host.ts:269-275,428-431でcallback呼出を取り除いてもnull Worktreeが拒否する。runner/tests/integration/awop-04-13-host-checkpoint.test.ts:56-75は有効な実Worktreeでjournal.list中にcurrentをfalseへ変え、次の検査が固有messageで拒否することを観測するが、初回から失効する入力ではないため厳密なB置換ではない。旧Execution更新の拒否はspec/requirements/03-request-contract.md:56-62にあるが、ここでのHost callbackとは異なる境界である。
- 報告（未検証）: worker failure — A: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:35-60は発行済みfixtureを使い、独立workerのexit code 1、createの固定失敗message、save回数0を確認する。runner/tests/unit/issued-worktree-fixture.ts:10-32はfake Gitでディレクトリを作るだけなので実Git観測は失敗し、runner/src/runtime/task-checkpoint-host.ts:101-137でworker失敗が拒否に変換される。これは不明Gitを成功Receiptにしない安全経路の証拠だが、同一messageに合流する他のworker異常の区別まではできない。直接workerとhost内workerは別instance。等価な代替は未確認。
- 報告（未検証）: worker timeout — D: runner/tests/unit/awop-04-13-host-checkpoint.test.ts:63-70はfake setTimeoutをdeadlineまで進め、汎用失敗messageとsave=0を確認する。runner/src/runtime/task-checkpoint-host.ts:108-126ではtimeout、error、exitが同じfailureへ合流し、fixtureは実Git repositoryではない。通常経路ではcreateのWorktree解決後のmicrotaskでworkerとtimerが設置され、テスト側がtickするためtimeoutが先行する設計だが、timeout処理を失ってもworkerのerror/exitが同じmessageを出せば通り得る。terminateは直接観測していない。前回Summaryの『実workerがbaselineで先に失敗する』可能性は、このmicrotask順序を考慮すると確定できず、ここではtimeout欠落時の代替失敗として扱う。停止しないworkerの決定的fixtureと期限後の失敗・停止の観測が必要。runner/tests/unit/awop-04-13-normal-checkpoint.test.ts:59-62は別のdeadline wrapperであり同一境界ではない。
- 報告（未検証）: B/C/E/Fには分類しない: 見つけた類似テストは入力境界・観測・faultの少なくとも1つが異なり、具体的な等価置換は示せない。Cは私的手順への過剰固定、Eは高コスト境界の重複、Fは旧または到達不能動作を要件とするが、今回その条件は成立していない。Dケースは必要な安全要件の削除ではなく、現テストの検出力の欠陥を意味する。
- 報告（未検証）: CI選択は別問題: runner/tsconfig.test.json:3-8とrunner/package.json:15-16,21-23はunitおよびintegrationをコンパイル・選択し、runner/.github/workflows/ci.yml:72-87は両suiteを起動する設定。対象unitは選択パターンに一致するため、今回のDはCI非選択ではなくassertion／fixtureによるfault遮蔽。実CI結果やskip状況は確認していない。

## Follow-up

- Dの各ケースは、他の条件を正常化したfixtureと対象故障を識別できる観測を追加し、許可された別作業でmutationを含め検証する。timeoutではworker失敗が代替できない制御を用意する。
- task-jsonとmissing-worktreeについても、誤った例外や後続guardに遮蔽されない検証が必要かを、公開契約としての拒否と特定guardの責務を分けて判断する。
