# control-draft-rollback-test-design-20261106 実行Summary

- Task: control-draft-rollback-test-design-20261106
- Worker: slot-1
- Attempt: 2e61f729-b75e-428c-94d7-a5073c1e8b72
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T05:10:28.787Z

## 実行結果

Draft と Verified Impact の実トランザクション内で、最初の Impact 更新後に失敗させる実DBテストを提案する。書き込み順序とロールバック対象は特定できたが、指定された読取範囲だけでは最終バッチの正式な実行コマンドと、既存の継続処理 fixture を失敗注入箇所まで再利用できることを確定できなかった。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件調査: 完了。DB、テスト、ネットワークへの接続やファイル変更は行っていない。

## Findings

- 報告（未検証）: 確認事実: requirements/04-workflow.md:156 は Validation と Verified Impact を一体の検証記録として送ることを要求し、同:160 は検証後の変更時に再検証を要求する。requirements/08-maps.md:92 は Verified Impact を実装と検証が完了した変更と定義する。これらの記述自体は、提案する失敗注入方式を規定していない。
- 報告（未検証）: 確認事実: 本番の再開経路は src/control-server/workflow/task-workflow-production-continuation.ts:596 で Serializable な client.$transaction の callback を開始し、同:618 で continueTaskWorkflowInTransaction を呼ぶ。IMPACT_REVIEW は同:498-505 から acceptWorkflowImpactInTransaction に進み、例外は workflowStep で再送出される。同:621-624 の外側の catch は例外を握り、Result を pending に残す。呼出側に例外が届くことを成功条件にしてはいけない。
- 報告（未検証）: 確認事実: src/control-server/persistence/task-impact-workflow-prisma.ts:534-539 は現在の Context を再構築し、発行済み Context と一致確認後に Draft を保存する。src/control-server/analysis/change-set-draft-ingress.ts:53-74 の検証を通ると mapChangeSet.create が最初の書き込みになる。その後、全 Planned node の網羅を確認し、taskImpactId 昇順で各 Impact に対して VERIFIED_IMPACT Evidence を create し、bindInTransaction が phase を PLANNED から VERIFIED に更新して validationEvidenceId を設定する（task-impact-workflow-prisma.ts:542-571、:411-460）。最後に継続済み Evidence が保存される（task-workflow-production-continuation.ts:565）。
- 報告（未検証）: 提案: 最も強い局所注入点は、最初の taskImpact.updateMany が実DBで成功し count=1 と確認された直後、二つ目の Impact の処理前に例外を投げる箇所。実際の Prisma interactive transaction を維持し、その transaction delegate の updateMany だけをテスト用に包み、実メソッドを await してから識別可能な例外を投げる。到達フラグと count=1 を記録し、Draft・最初の Evidence・Impact 更新が発生した後の失敗であることを証明する。既存のテストヘルパーにこの注入点は確認できず、テスト側のラッパー追加が必要。Prisma delegate のラップ方法と本番入口への接続は未検証であり、実現済みとは扱えない。
- 報告（未検証）: 代替案: 少なくとも二つの Planned Impact を用意し、二つ目の証跡 ID `workflow-impact-` + SHA-256(`<mapChangeSetId>:<secondTaskImpactId>`) と同じ主キーの Evidence を事前投入する。二つ目の evidence.create が一意制約で失敗すれば、Draft と一つ目の Evidence・Impact 更新より後の実DB障害になる。Evidence.evidenceId は主キーである（prisma/models/map-artifact-audit.prisma:243-244）。ただし失敗前に本当に一つ目の更新へ到達したことを別途観測しないと、前段の検証失敗と区別できない。衝突用 Evidence は事前状態として残るため、ロールバック後の不在を期待してはいけない。
- 報告（未検証）: fixture 案: tests/integration/awop-04-13-continuity-validation.test.ts:523-560 の prepareTask と同:744-800 の通常経路を使い、割当・実行後に IMPLEMENTATION、PASS の VALIDATION、PASS の EVALUATION を完了し、IMPACT_REVIEW の SUPERVISION command を得る。対象は同一 Project、Repository、現在の IMPACT Map と実行・Contract・restore generation に結び付く二つ以上の PLANNED Impact とし、Supervisor result は現在の全関連 node を既存 node として網羅し、未確認項目・edge を含めない。Context と receipt は本番経路で生成し、手製の受理済み receipt とみなさない。テスト前に Impact 行、既存 Evidence、Draft、継続済み記録をスナップショットする。
- 報告（未検証）: 期待値: 注入到達を確認したうえで、transaction 終了後に対象 Draft が存在せず、今回作成された VERIFIED_IMPACT Evidence が存在せず、全対象 Impact の phase・validationEvidenceId・元の evidenceId が事前状態と一致することを確認する。継続済み Evidence、VerificationSnapshot、Finalizer pending が増えないことも確認する。衝突方式なら事前投入の衝突 Evidence は変化せず残る。注入を除いた同じ入力の成功対照では Draft 一件と各 Impact の VERIFIED／証跡紐付けを確認する。
- 報告（未検証）: 既存テスト: tests/integration/awop-04-13-continuity-validation.test.ts:790-800, :890-899 は本番成功経路の Draft・Verified Impact・後続 Snapshot を確認するが、書き込み後の失敗は確認しない。tests/integration/awop-08-06-verified-impact-workflow.test.ts:179 以降は既存 Snapshot による Impact の検証・失効・Baseline を実DBで確認するが、Draft と証跡の一括ロールバックは対象外。tests/unit/awop-04-13-result-continuation.test.ts の transaction double は実DB rollback の証明にはならない。
- 報告（未検証）: 実行条件: 新規ケースは実装後の最終バッチでのみ、専用テストDBと対象テストの既存ゲートを使って実行する。継続処理テストは RUN_DATABASE_INTEGRATION=1 と continuity_<32桁の16進数> の所有スキーマを要求する（tests/integration/awop-04-13-continuity-validation.test.ts:43-50）。指定範囲に package.json と fixture の実装が含まれないため、ビルド・スキーマ準備を含む正式な単一ケース実行コマンドは確定できない。skip を成功と数えない。

## Follow-up

- 最終バッチの正確な実行手順と fixture の再利用可能性を確定するため、package.json、関連 CI 定義、tests/fixtures/task-workflow-continuity.ts および task-workflow-provider.ts を読取範囲に追加する。
