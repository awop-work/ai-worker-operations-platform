# test-audit-runner-batch-003 実行Summary

- Task: test-audit-runner-batch-003
- Worker: slot-1
- Attempt: d6156076-125e-4b51-a6bb-1fe77e1cf5e7
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T14:33:48.532Z

## 実行結果

静的調査では対象6ファイルに16個のtest宣言、ループ展開後28件の登録ケースがある。主分類はA 26、C 1、U 1、B/D/E/F 0。実行条件とテスト価値は別軸で重なり得るため、CIでの収集・プラットフォーム条件は別途記載する。テストは実行していない。Coordinator指定baselineはceec19caf5a86c11c8bd5c9709473338aa5586aeで、提示された開始時Git情報のHEAD短縮形ceec19cと整合するが、実際の完全なHEADや作業中の差分は独立検証していない。

## 変更Path

- なし

## 検証

- 静的読取: 指定6ファイル、package.json、.github/workflows/ci.yml、.github/workflows/runner-release.yml、関連requirements: 対象宣言とループを手作業で確認。テスト・ビルド・外部接続は実行していない。
- tests配下のAGENTS*.mdおよびCLAUDE.mdのファイル名探索: 該当なし。

## Findings

- 報告（未検証）: CI: package.json:15-16,21-23ではnpm testはunitのみ、test:integrationはコンパイル後integration globを実行する。.github/workflows/ci.yml:16-19,72-95はself-hosted macOS ARM64で全integrationを実行し、skipがあれば失敗する。対象は条件付きの署名配布テストを含めCI収集対象であり、実際の実行成否は未確認。awop-05-10-c0-distribution-signing.test.ts:25-27はdarwin/arm64以外でskipされるが、指定CI条件では満たされるのでDではない。
- 報告（未検証）: 要件根拠: requirements/05-local-runner.md:98-119はLease失効時の停止、Cancel時のCheckpoint禁止、再接続時の照合を規定し、requirements/03-request-contract.md:58-60は古いExecutionの更新拒否を規定する。以下のAは重要契約・障害検出を理由とする暫定的な維持推奨であり、全リポジトリに同一検出の代替が存在しないことの完全な証明ではない。
- 報告（未検証）: tests/integration/awop-01-06-prop-correlation-runner.test.ts:22 — A: authenticated sessionとcommandのtask/execution/operation/repository/sessionを追跡投影し、requestIdと結果への内部ID漏出を拒否。投影の凍結・キー集合も検査する。1宣言1ケース。
- 報告（未検証）: tests/integration/awop-04-13-host-checkpoint.test.ts:35 — A: 実Git/worktree/journal/storeで保存と読戻し、期限切れsession、停止結果receipt、再起動復元、異なるcommand/result、変更後worktreeや改ざんstorageの拒否を一つのケースで検査。
- 報告（未検証）: tests/integration/awop-04-13-host-checkpoint.test.ts:163 — A、saveFails=false: 実子processとGit、模擬HTTPのLease喪失、安全停止、保存済みreceipt、ACK喪失後の再送・再起動、変更後の再生拒否と二重起動防止を検査。
- 報告（未検証）: tests/integration/awop-04-13-host-checkpoint.test.ts:163 — A、saveFails=true: 同一経路でstorage障害時も安全停止・結果再送し、receiptを出さず子processを再起動しないことを検査。ループの登録値は[false,true]、2宣言ではなく1宣言2ケース。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-supervisor.test.ts:10 — A、fault=none: fixture子processを介したread-only Host channelの成功、owner traceと提案参照を検査。nonce/reference/symlinkを含む登録値は[none,nonce,reference,symlink]。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-supervisor.test.ts:10 — A、fault=nonce: Host channelの不正nonceを拒否する。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-supervisor.test.ts:10 — A、fault=reference: 不正参照を含むfixture結果を拒否する。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-supervisor.test.ts:10 — A、fault=symlink: fixture結果のsymlinkを拒否する。以上は1宣言4登録ケースで、各ケースは起動引数と起動回数も確認する。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-supervisor.test.ts:21 — A: Claude read-only未対応とowner不一致の双方を拒否し、processを起動しない。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-supervisor.test.ts:24 — A: 不適格draftをselect/launch前に拒否する1登録ケース。内部反復パラメータはwrong Runner、Task-bound draft、existing proposal、unconfirmed evidence、unresolved callsの5種類であり、5個の独立登録ケースではない。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:50 — C: テスト用clock自身のdetached callback、タイマー削除・snapshot実行順を確認する。製品clockや外部契約ではなくfixtureの実装詳細である。ただし他のテストの信頼性を支えるため、削除するならfixtureの代替保証を検討する。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=natural: 自然終了後のcheckpointとACK喪失再送、session/generation/runner・contract不一致、未知sourceおよび保存後のworktree変更拒否を検査。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=stop: 実processへのSTOP後、checkpoint receiptと再送、contract保存、worktree変更拒否を検査。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=lease: Lease喪失で実processが安全停止し、receiptとcontractを保存、新規受領を禁止する。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=cancel: 実行中のCancel後に新規checkpointが作成されないことを検査。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=save-fails: 保存失敗でcheckpoint要求を拒否、processは安全停止し、checkpointを残さない。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=unreleased: journalでresource未解放を模擬し、checkpoint要求と保存を拒否する。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=referenced-contract: journalにある完全contractを参照のみのworkflowから復元し保存、ACK喪失後も同一結果を再送する。
- 報告（未検証）: tests/integration/awop-04-13-normal-checkpoint.test.ts:95 — A、scenario=wrong-owner: owner不一致のcheckpoint要求を拒否し保存しない。8シナリオは1宣言8登録ケース。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:37 — A、processExitCode=0: 実processとGitを使いvalidation成功、result ID、HTTP再送、journal再生、新操作IDを検査。内部にchange=[session,generation,none]×readFails=[false,true]の6反復があり、結果読取中のstale拒否、journal状態と通知抑止を検査する。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:37 — A、processExitCode=1: validation失敗をworkflow/resultへ反映し、HTTP再送とjournal再生の同一性を検査。exit code登録値は[0,1]で1宣言2登録ケース。両ケースにchannel fault=[valid,nonce,trace,secret,path,symlink,oversize,request-swap,directory-swap]の9内部反復があり、受理・拒否と再読拒否を検査する。内部反復は追加のtest登録ではない。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:272 — A: 実Gitのcontent digestをManual Integrationと照合し、偽造Implementation、変更・復元されたValidation、削除bytes、実行bit、異物channelを検査する。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:355 — A: Claudeのread-only未対応stage=[EXPLORE,EVALUATION,SUPERVISION]、不正なbranch/worktree IDの2入力でchannel作成前に拒否し、正しいidentityは受理する。内部反復は追加登録ではない。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:389 — A: migration前の固定golden worktree/branchを実Gitで2回再利用し、checkpoint Git bytesとidentityを維持する互換性を検査。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:427 — A: IMPACT_REVIEWをread-onlyで準備し、変更なしの結果を受理、review中のsource変更を拒否。changed=[false,true]は1ケース内の反復。
- 報告（未検証）: tests/integration/awop-04-13-runner-workflow.test.ts:459 — A: 実Git finalizerでstale snapshot拒否、WORKTREE/INDEX競合拒否、commit成功とidempotent replay、commit後driftの安全停止と再実行防止を検査する。WORKTREE/INDEXは内部反復。
- 報告（未検証）: tests/integration/awop-05-10-c0-distribution-signing.test.ts:25 — A: darwin/arm64で合成runtimeを用いたunsigned DMG作成、checksum、nested Keychain Bridge bundle配置・実行権限とdistribution検証を確認する。正式署名やnotarizationの証拠ではない。
- 報告（未検証）: tests/integration/awop-05-10-c0-distribution-signing.test.ts:146 — U: 合成Profile wildcard、App/Bridge署名情報を入力し、導出entitlementsの一致を検査する。署名実機ではなく純粋な契約検証であり、同一境界・故障を検出する代替テストの有無を十分に確認できていないためA/Bの判定を保留する。

## Follow-up

- なし
