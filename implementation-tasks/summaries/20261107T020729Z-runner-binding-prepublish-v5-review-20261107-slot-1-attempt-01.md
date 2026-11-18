# runner-binding-prepublish-v5-review-20261107 実行Summary

- Task: runner-binding-prepublish-v5-review-20261107
- Worker: slot-1
- Attempt: 8281455a-2a8a-4c46-8b86-65b09402bb4d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-07T02:07:29.526Z

## 実行結果

指定ハッシュの未適用パッチを現行ソース、指定要件、テストソースおよび提供された検証結果と静的に照合した。候補による新たな回帰は確認できなかった。先行レビューの同一Lifecycle内の別Task、拒否後のJournal再送、実Worktreeを使う手動統合の検証不足には、それぞれ対応するテストソースと成功の要約が追加されている。一方、Binding公開中にSessionが失効した場合、候補は公開後のTask起動を止めるが、公開済みBindingは残り得る。これは変更前からの未解決事項であり、受入判断には影響範囲の確認が必要。

## 変更Path

- なし

## 検証

- shasum -a 256 .runner-binding-prepublish-v5-review-20261107.patch: c2dac38e0ed3324460521ae9778ae80d29348dc9042048fadb8aa09e9dc7b322。指定値と一致。
- git apply --check .runner-binding-prepublish-v5-review-20261107.patch: 現行Runnerソースに対する適用可能性の確認は終了コード0。パッチは適用していない。
- 指定範囲のパッチ、要件、Ticket、Runnerソース、テストソースおよび検証要約の静的確認: アプリケーション、テスト、ネットワーク接続は実行していない。成功件数は提供された要約の報告であり、実行ログから独立に確認した結果ではない。

## Findings

- 報告（未検証）: 既存の未解決事項: Bindingの非同期公開中にSession切断・再接続またはGeneration変更が起きると、候補の公開後チェックは旧指示による後続のTask起動を拒否するが、すでに開始された公開は取り消さない。ファイルストアはBindingを永続化し、後のRemote Cancel解決に使用するため、失効後に残ったMappingを後続処理が使用する影響は別途確認が必要。これは公開前だけにcurrentnessを確認していた現行経路から存在する競合であり、候補が新設した回帰とは判断しない。根拠: spec/.runner-binding-prepublish-v5-review-20261107.patch:11、runner/src/execution/runner-task-ingress.ts:669、runner/src/cancel/remote-cancel-repository-binding-state.ts:510、spec/implementation-tasks/05-local-runner/tickets/AWOP-05-05-C0-transport-session.md:22。
- 報告（未検証）: 確認した事実: 候補は有効な発行済みWorktreeとTask IDを公開前に確認し、標準Binding sourceで発行元Lifecycle、Task、Projectを照合する。既存のRepository照合も維持する。追加テストのdifferent taskは同じLifecycleで別Taskを準備しており、先行レビューで求めた独立した負例に対応する。根拠: spec/.runner-binding-prepublish-v5-review-20261107.patch:11、spec/.runner-binding-prepublish-v5-review-20261107.patch:30、spec/.runner-binding-prepublish-v5-review-20261107.patch:101、runner/src/repository/task-worktree-lifecycle.ts:645。
- 報告（未検証）: 確認した事実: 偽造・取消済み・別TaskのWorktreeを拒否する追加テストは、公開と起動がないことに加え、JournalのFAILEDと同一指示の再送結果を検査する。公開中のSession／Generation変更についても、追加Unit Testは起動されないこと、JournalのUNKNOWN、および再送で再解決・再公開・再起動しないことを検査する。根拠: spec/.runner-binding-prepublish-v5-review-20261107.patch:145、spec/.runner-binding-prepublish-v5-review-20261107.patch:195。
- 報告（未検証）: 検証要約の報告: 型検査、関連UnitとローカルEntrypoint Integrationの計95件、実Git Worktree・正式Binding source/store・子Process・模擬HTTP・Journal再送を通す通常Workflowの成功・失敗各1件、および実Worktreeと正式Bindingを通す手動統合Probe 1件が成功したとされる。通常Workflow Probeは再送時の結果一致と起動・公開回数を検査し、手動統合ProbeはCONFIRMEDと再送時の再公開なしを検査する。根拠: spec/.runner-binding-prepublish-v5-evidence-20261107.md:6、spec/.runner-binding-workflow-probe-review-20261107.ts:38、spec/.runner-binding-workflow-probe-review-20261107.ts:149、spec/.runner-binding-manual-probe-review-20261107.ts:125、spec/.runner-binding-manual-probe-review-20261107.ts:226。
- 報告（未検証）: 検証の限界: 実RunnerTransportSessionのProbeは4条件で起動Portの呼出回数を検査するが、HTTPと起動Portは模擬され、公開済みBindingの後続利用やJournal再送はこのProbe自身では検査しない。手動統合Probeもローカル履歴と一部模擬Portを使用し、通常の手動統合Integration本体は未実行と報告されている。Hosted CI、実macOS VM、署名済み配布も未検証。根拠: spec/.runner-binding-session-real-transport-review-20261107.ts:17、spec/.runner-binding-session-real-transport-review-20261107.ts:46、spec/.runner-binding-manual-probe-review-20261107.ts:125、spec/.runner-binding-prepublish-v5-evidence-20261107.md:9。

## Follow-up

- Binding公開中のSession／Generation失効後に残るMappingが、認証済みRemote Cancelや後続の正当な処理に与える影響と、必要な収束方法を確認する。
- 実行権限のある担当者が、通常の手動統合Integration本体と対象CIでの実行を確認し、必要に応じて実行ログを受入証拠として残す。
