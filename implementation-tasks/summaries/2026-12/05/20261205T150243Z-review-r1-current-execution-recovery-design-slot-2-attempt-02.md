# review-r1-current-execution-recovery-design 実行Summary

- Task: review-r1-current-execution-recovery-design
- Worker: slot-2
- Attempt: 17e18238-c896-4bb2-9c9d-7de69dcda55a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T15:02:43.556Z

## 実行結果

再接続後の現Sessionで旧操作の対象状態を観測し、RESUME前に独立した回復記録へ保存する方針を提案する。既存の認証と読取処理は再利用できるが、通常のFinalizer結果配送や継続処理は旧Session・旧Executionを前提とするため、そのまま流用できない。Journalの証拠と再開後の継承方法には未解決事項があり、実装可能な確定設計としては未完成。

## 変更Path

- なし

## 検証

- 指定された実装・要件・Coordinator記録の読み取り: 関連箇所を静的に照合。テスト、DB接続、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【観察・認証】最も安価な候補は、現SessionのRunner device credentialと既存HTTPS認証境界である。runner_finalizer_queue.rs:78-92のauthenticatedはconnected_runnerと有効期限内のactive device credentialを確認し、同:199-218のcheck_scopeはMembership、TASK_EXECUTE、Runner／Repository Bindingを確認する。ただし、これらの関数は既存Finalizer配送内部にあり、回復用routeへの抽出・配線が必要。認証済み現Session自体は旧Executionへの書込権限ではない。
- 報告（未検証）: 【観察・再利用不可】runner_finalizer_queue.rs:299-308のclaimはExecutionのSessionを現Sessionに限定し、同:396-435のdeliveryは旧割当Sessionとの一致と稼働中の現Executionを要求する。runner_task_liveness.rs:238-253のGit reportもauthorize_scopeを通る。これらの条件を緩めて旧結果を配送すると、requirements/12-acceptance-scenarios.md:91-95の旧Execution報告拒否に反する。
- 報告（未検証）: 【観察・順序】runner/runtime/task_cli.rs:350-362ではvalidate_resumeがclaim送信より先に実行され、runner/recovery/local.rs:324-335はunconfirmedExternalが残るとExternalUnconfirmedを返す。runner_task_resume.rs:177-202で新Executionが作られるため、新Executionを先に取得してから旧操作を照合する案はこの停止条件を解消できない。
- 報告（未検証）: 【提案・境界と順序】現Sessionで認証後、対象旧Execution・旧Session・operationを特定する回復照会を行い、Runnerが読取専用で対象を再観測する。Control Planeは現Sessionの権限を再確認したうえで観測事実を旧結果とは別の耐久記録に保存し、Runnerはその記録への応答を確認してからローカルJournalの該当未確認項目を回復済みとして扱い、既存のRESUME検証へ戻る。対象が不明、変更済み、権限失効、取消し、証拠不足ならWAITING／排出保留とし、Git書込みもRESUMEも行わない。
- 報告（未検証）: 【提案・Sessionと競合】回復要求はproject、repository、task、旧execution、旧session、runner、現session、旧operation ID、command ID、command digest、snapshot ID、旧・現restore generation、観測IDと観測対象を固定する。旧Sessionは同じRunnerに属し閉鎖済み、旧Leaseは解放済み、Taskは取消しされていない再接続待ち、現Sessionは接続中でcredentialが有効、現権限とBindingが有効であることを保存時にも検証する。まず旧generationと現generationが等しい場合だけ対象とし、異なる場合は保留する。観測は短時間だけ有効な現Session固有の単発challengeに結び付け、保存時にchallenge期限・Session・状態・対象を再確認する。具体的なTTLは未確定で、期限切れ・Session変更後は新たな読取が必要。
- 報告（未検証）: 【提案・Commit証拠】旧命令とJournalのoperation ID・digest・snapshot・branch・旧Executionの一致に加え、同じWorktree／Repository Binding、旧作業の停止、検証済み内容digest、記録された元HEAD／parent、現在のbranchとclean状態、候補CommitのSHA・parent・内容digestの一致を確認する。候補がない、複数ある、parentや内容が異なる、読取不能なら保留。runner/finalizer.rs:227-235の既存再照合はlocate_commitにparent=Noneを渡しており、これだけで過去の操作によるCommit作成を証明できるとは判断できない。
- 報告（未検証）: 【提案・Push証拠】旧命令のRepository、branch、commit SHA、同一operation／digest、および前段Commitと検証Snapshotの対応を確認し、同じRepositoryの正確なrefs/heads/<branch>を読んでSHAが命令対象と一致することを確認する。異なるSHAは変更済み、ref不在・認証失敗・読取不能・曖昧な応答は未確認として保留する。runner/repository/system_worktree/finalizer/remote.rs:114-123,208-217に正確なrefの読取があり、runner/finalizer.rs:339-357に既存の照合判定がある。
- 報告（未検証）: 【提案・Draft PR証拠】対象Repositoryの正確なremote refが期待SHAであり、完全な一覧から同じhead、base、head SHAの一意なopen・draft PRを得て、番号とRepositoryに属する正規URLを確認する。複数候補、一覧の切断、取得失敗、PR不在は未確認、異なるSHAやclosed／non-draftは変更済みとして保留する。runner/finalizer/reconcile.rs:5-87とrunner/repository/system_worktree/finalizer/remote.rs:126-164に対応する読取・判定がある。
- 報告（未検証）: 【観察・証拠の意味】Commit、Push、PRの現在状態が一致しても、旧操作がその状態を作成したという歴史的な因果関係は証明できない。観測記録は『対象状態が現時点で満たされている』とし、旧Runnerによる書込み成功やAudit上の作者を捏造しない。旧Journalに別途検証可能な成功記録がある場合も、その真正性と現状態の照合は別々に扱う。
- 報告（未検証）: 【提案・永続化と再送】runner-finalizer-command.prismaおよびmigration.sqlの既存queue行は旧割当と結果の状態制約を持つため、旧result_payloadを成功に書き換えない。既存のEvidence／Audit境界が独立した回復観測と一意制約を安全に表現できるか確認し、足りなければ別の回復観測レコードを追加する。現Sessionとchallenge、旧操作、観測内容digestを一意に束ね、同一要求の再送は同一結果を返し、同一IDで異なる内容は拒否する。保存は旧queue行・Task・Session・権限と競合する変更をロック／serializable transactionで検査し、Auditと観測記録を原子的に保存する。
- 報告（未検証）: 【観察・継続と排出】runner_workflow_finalizer_observation.rs:36-66,90-133のappendは稼働中Leaseを前提にREVIEWの統合確認commandを作成し、旧操作の回復観測ではない。runner_workflow_finalizer_recovery.rs:40-50,121-139,310-364はDELIVERED成功結果、現generation、旧Executionに結び付くSnapshotや現Leaseを前提にする。回復観測をDELIVEREDに偽装して既存continuationを起動してはならない。awop-db.rs:160-170はPENDING／CLAIMED、REMOTE_STATE_UNKNOWN、未処理continuationを排出阻害として数えるため、回復観測を追加する場合は未解決項目を塞ぎ続け、確認済みでも安全な引継ぎとAuditが耐久化されるまで排出を解除しない。
- 報告（未検証）: 【提案・変更候補】Control Planeはrunner_finalizer_queue.rsの認証・scopeの共通化、回復専用routeと永続化、runner_task_resume.rsの回復記録確認、runner_workflow_finalizer_recovery.rsの新Execution下の安全な引継ぎ、awop-db.rsの排出判定、および必要ならprisma/models/runner-finalizer-command.prismaと新migration。Runnerはruntime/task_cli.rs、runtime/recovery_session.rs、recovery/local.rs、finalizer/reconcile.rsとtransport/finalizerでRESUME前の観測と応答確認。Protocolはcrates/awop-protocol/src/rules/runner/finalizer.rsと対応する公開schemaに、旧結果とは異なる観測要求／応答を追加する候補。route登録やschemaの具体的な所有pathは未調査であり確定ではない。
- 報告（未検証）: 【提案・検証】専用DB統合試験で現Sessionによる1件の観測受理と重複再送、変更payloadの拒否、旧Session・失効credential・取消し・権限失効・期限切れ・generation不一致を検証する。Runner試験でCommit／Push／PRの一致、ref不一致、不在、読取不能、複数PR、途中の状態変更を検証し、すべての回復経路でCommit／Push／PR作成呼出しがゼロであることを記録する。観測後のクラッシュ、並行RESUME、競合更新、Audit一回、continuationと排出の停止・引継ぎも確認する。

## Follow-up

- 旧FinalizerのJournalに元HEAD、候補Commit、command digest、停止確認が耐久保存されているか、runner/recovery/local.rsとrunner/finalizer.rsの呼出し先を指定範囲内で追跡して確認する。十分な証拠がないCommitは回復対象から外す。
- 観測後に外部refやPRが変化し得るため、RESUME後にどの時点で再照合し、どの既存Snapshot／前段記録を新Executionへ引き継げるかを決定する。DB transactionは外部Git状態をロックできない。
- 既存Evidence／Auditのschema、一意制約、削除・保持規則、production route配線を確認し、独立レコードの最小構成とchallengeのTTLを確定する。現行のread scopeだけでは具体的な保存先と実配線を断定できない。
- 旧generationからの復旧、手動FinalizerのAssigneeによる明示再開、観測済み状態を次段の前提として採用する条件について要件判断を得る。現提案はgeneration不一致を保留とする。
