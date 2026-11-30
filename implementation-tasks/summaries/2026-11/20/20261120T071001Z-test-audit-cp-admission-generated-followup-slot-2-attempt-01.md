# test-audit-cp-admission-generated-followup 実行Summary

- Task: test-audit-cp-admission-generated-followup
- Worker: slot-2
- Attempt: 2e64c5c2-663b-4f6d-a258-155dd8fd3d4b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:10:01.139Z

## 実行結果

21件を個別に調査した。A–Fの分類基準と既存受入レポートは今回の契約に含まれていないため、全件を暫定Uとする。実DBの残存行数は各ケースで確認する設計だが、到達・原因を特定しないgeneric rejectionだけでは狙った拒否や書込み後rollbackを実証できない。missing-file-impactは例外的に判定段階を追加観測する。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象テスト、producer、関連unit、C4正式Ticket、関連要件、CI workflowとworkflow gateを確認。テスト・DB接続・外部接続は実施せず。

## Findings

- 報告（未検証）: 共通観測: tests/integration/awop-04-13-initial-plan-admission.test.ts:456-514 は新規fixtureに対して repository.create の任意のrejectを受け入れ、その後 :411-420 の7種類のproject-scoped行数が0であることを検査する。DBに残存効果がないことは検査するが、トランザクションが対象のguardや書込みに到達したこと、あるいは既に書かれた行がrollbackされたことは一般には示さない。fixture/setup失敗はassert.rejects外なので通常テスト失敗となるが、create内の無関係な早期エラーは通過させる。
- 報告（未検証）: 1. relation — U。入力: 関連Edge削除 (:461)。観測: generic rejectと7種の残存行数0。対象感度: confirmed association不足の拒否を意図するが、先行するsource/認可/DBエラーでマスク可能。想定guard: src/control-server/persistence/task-plan-workflow-impact.ts:123-162。
- 報告（未検証）: 2. old-graph — U。入力: Code GraphをSUPERSEDED (:462)。観測は共通。対象感度: graphの現行性を意図するが、先行エラーや別のBaseline検証でもreject可能。workflow-impact.ts:55-72,123-133。
- 報告（未検証）: 3. old-impact — U。入力: Impact MapをSUPERSEDED (:463)。観測は共通。対象感度: map現行性を意図するが、先行エラーまたはBaseline検証によりマスク可能。workflow-impact.ts:55-72。
- 報告（未検証）: 4. old-root — U。入力: Map Root versionを2へ変更 (:466)。観測は共通。対象感度: Map version一致を意図するが、先行エラーでマスク可能。workflow-impact.ts:65-72。
- 報告（未検証）: 5. old-commit — U。入力: repository currentCommitSha変更 (:467)。観測は共通。対象感度: 現在commit整合を意図するが、先行エラーでマスク可能。workflow-impact.ts:55-57。
- 報告（未検証）: 6. unconfirmed — U。入力: EdgeをPROPOSEDへ変更 (:468-471)。観測は共通。対象感度: confirmed Edge不足を意図するが、先行エラーまたは他のproof不備でマスク可能。workflow-impact.ts:139-162。
- 報告（未検証）: 7. wrong-repository — U。入力: 別repositoryを作成しgraphの所属を変更 (:472-478)。観測は共通。対象感度: repository一致を意図するが、先行エラーや現行Baseline不足でもreject可能。workflow-impact.ts:55-72,128-133。
- 報告（未検証）: 8. old-node — U。入力: graph version nodeをRETIRED (:464-465)。観測は共通。対象感度: node/association endpointの現行性を意図するが、先行エラーやproof不足でもreject可能。workflow-impact.ts:61,147-162。
- 報告（未検証）: 9. wrong-requester — U。入力: source requesterを書換え (:479)。観測は共通。対象感度: requester bindingを意図するが、admission以前を含む任意のcreate内エラーにマスクされる。task-plan-workflow-admission.ts:122-128。
- 報告（未検証）: 10. wrong-project — U。入力: proposal projectを書換え (:480)。観測は共通。対象感度: project bindingを意図するが、入力parser等の先行rejectでも通過可能。task-plan-workflow-admission.ts:79-98,122-128。
- 報告（未検証）: 11. generation — U。入力: restoreGenerationを1増加 (:481)。観測は共通。対象感度: generation fenceを意図するが、先行するsource/request/membership等でマスク可能。task-plan-workflow-admission.ts:122-151。
- 報告（未検証）: 12. old-contract — U。入力: proposal contractVersionNumberを1へ変更 (:482)。観測は共通。対象感度: sourceと承認Contractのversion一致を意図するが、先行parserや保存エラーでマスク可能。task-plan-workflow-admission.ts:129-132。
- 報告（未検証）: 13. old-request — U。入力: proposal requestVersionを3へ変更 (:483)。観測は共通。対象感度: 現Request version一致を意図するが、先行source/DBエラーでマスク可能。task-plan-workflow-admission.ts:135-141。
- 報告（未検証）: 14. viewer — U。入力: additional REQUEST_CREATORを付けprimary roleをVIEWERに変更 (:484-487)。観測は共通。対象感度: 必要な権限検査を意図するが、先行エラーでマスク可能。実装はprimary roleの2権限を検査するためadditional roleの互換要件は別途要確認。task-plan-workflow-admission.ts:142-149; formal ticket C4:85-87。
- 報告（未検証）: 15. approval — U。入力: 保存approvalをREJECTEDに変更 (:488)。観測は共通。対象感度: 承認失効を意図するが、任意の早期createエラーでも通る。別の実DB callbackケースは失効時の明示codeを照合するが、同一fixture・producerケースではない (:311-318)。
- 報告（未検証）: 16. missing-impact — U。入力: 2番目taskのplannedImpactを空にする (:489)。観測は共通。対象感度: 空draft拒否を意図するが、parser、先行taskの影響保存、その他早期エラーでマスク可能。workflow-impact.ts:32-37。
- 報告（未検証）: 17. missing-file-impact — U。入力: 両taskから物理FILE impactを除去 (:490-492)。観測: generic rejectと7種の残存行数0に加え PEER_PHYSICAL/NEEDS_REVIEW/unknown=true を厳密照合 (:509-513)。これにより当該診断までの到達と物理比較のunknownを観測する。他の20件より原因に敏感だが、診断直後のreject自体の型は照合していない。task-plan-workflow-admission.ts:204-208。分類基準不在のためU。
- 報告（未検証）: 18. policy — U。入力: admission policyを未指定 (:497-500)。観測は共通。対象感度: policy不足を意図するが、先行するsource/request/membership/generationやDBエラーでマスク可能。task-plan-workflow-admission.ts:122-155。
- 報告（未検証）: 19. capacity — U。入力: RUNNABLE_QUEUE project上限を1に設定し2 taskを投入 (:497-500)。観測は共通。対象感度: capacity拒否と先行queue書込みのrollbackを意図できるが、queue到達・最初の投入成功を記録しないため早期エラーにマスクされ、部分書込み後rollbackも示さない。task-plan-workflow-admission.ts:214-223。
- 報告（未検証）: 20. conflict — U。入力: 2 taskのscopeとplannedImpactを一致させる (:493-496)。観測は共通。対象感度: 実競合を意図するが、先行impact/source/DBエラーや別のunknown判定でもreject可能。task-plan-workflow-admission.ts:197-212。
- 報告（未検証）: 21. partial-write — U。入力: 実producer後にtransaction内queue行数2をassertし意図的throw (:502-507)。観測は共通。特に内側のassert失敗やproducerの早期失敗も外側generic assert.rejectsに吸収されるため、2 queue行の観測や意図的throwへの到達を証明しない。正常producerの別テストは成功時4 impact・2 queue等を検査するが、この失敗トランザクションの到達証拠ではない (:422-454)。
- 報告（未検証）: 同境界比較: 同ファイルのcallback rollback (:280-310) はcallback内でtask countを検査し外側で複数行数0を確認するが、最初のgeneric rejectはcallback内部assertの失敗も吸収し得る。正常producer (:422-454) は実DB成功・並行再送・snapshot hash・変更後の明示version conflictを検査する一方、21の否定条件を個別に再現しない。unit testは同じproducerのpolicy/capacityについて明示code (:310-335)、conflict診断 (:386-395)、source違反 (:265-290)、association違反 (:415-434) を検査するが、mock境界であり実DB rollbackの代替ではない。
- 報告（未検証）: 正式根拠: implementation-tasks/04-workflow/tickets/AWOP-04-13-C4-initial-plan-workflow-admission.md:35-52 は現在source・承認・Map・実Conflict・policyと同一transaction、拒否時にRunnable Queueを残さないことを要求する。requirements/04-workflow.md:96-110 はSupervisorのPlanned ImpactとConflict Review、requirements/08-maps.md:86-96,162 はMapとTaskの関連を扱う。C4:14-18は過去の固定distで25件成功と記録するが、今回の実行証明でも個々のreject原因の証明でもない。
- 報告（未検証）: CI選択: .github/workflows/ci.yml:33-39 の通常checkは RUN_DATABASE_INTEGRATION=0、対象の実DBテストは tests/integration/awop-04-13-initial-plan-admission.test.ts:18,456-458 でskipされる。PR critical gateの明示リスト (:68-105) に対象ファイルはない。workflow_dispatchのworkflow matrix (:158-195) が呼ぶ .github/actions/run-workflow-database-gates/action.yml:1-95 の明示リストにもない。よって調査したこれらのgateで対象21件が実DB選択される証拠はない。CI実行の成否は未確認。
- 報告（未検証）: 提案: ケースごとに期待codeと診断段階を捕捉し、狙いのguard以前のエラーを失敗にする。partial-writeとcapacityはtransaction内で所定の書込み到達を外側の独立したフラグ等で確認し、外側でreject後のDB行数0と合わせる。観測箇所が例外に吸収されない設計とし、成功fixtureとの同一境界比較を保持する。分類や削除・統合はA–F定義と互換性調査後に判断する。

## Follow-up

- ユーザーのA–F分類定義と、参照すべき既存受入レポートを提示してください。分類基準と比較対象がないため、B/E/Fを含む最終分類や削除・統合の互換性判断は未完了です。
- 指定baselineのGit HEAD一致は提供された開始時スナップショットの短縮commit表示のみで、独立した完全hash確認は行っていません。必要なら読み取り専用のGit確認を別途実施してください。
