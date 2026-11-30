# test-audit-control-plane-batch-079 実行Summary

- Task: test-audit-control-plane-batch-079
- Worker: slot-2
- Attempt: 4f4d2a08-7b13-4174-87d1-e9ffdf758632
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:13:31.372Z

## 実行結果

静的調査のみ。3ファイルの宣言17件、登録されるテスト17件を確認。暫定分類はA 15、U 2、B/C/D/E/F 0。Aは重要な境界を検出するという判定であり、リポジトリ全体で代替が存在しないことの証明ではないため、厳密な一意性判定は未完了。テスト本文内のループは別テストを登録しない。変更なし、テスト実行なし。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、CI workflow、tsconfig.control-plane-tests.json、compiled-test runner、関連要件: 完了。テスト実行なし。完全な重複・一意性調査と実際のCI結果の確認は未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 のPRおよび手動実行のcheckが npm run check を実行し、package.json:51-53 でビルド後 test:run:regular へ進む。tsconfig.control-plane-tests.json:69 が3ファイルを含み、scripts/quality/run-compiled-tests.ts:44-60,98-125 がコンパイル済み .test.js を探索・実行する。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象は integration パスのみであり、このunit 3ファイルは除外されない。先行ステップ成功が前提で実際のCI成功は未確認。実行状態とテスト価値は独立して重なり得る。Dの証拠なし。
- 報告（未検証）: r8 = tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts。r8:91 A — RequestとContractの独立した版番号一致受理、各旧版のstale拒否、不完全なContract参照のnot-foundを検証。
- 報告（未検証）: r8:142 A — Project reader経由のTask PlanとTask参照、正しいProject指定、外国ProjectのPlan拒否を検証。呼出し数のassertは実装依存の側面があるが、主要なProject境界の検査と混在。
- 報告（未検証）: r8:287 A — repositoryのProject複合キー読取り、提案の外国Project、異なるContract、異なるPlan IDのエラーを検証。selectおよび正確なquery形状のassertも同居。
- 報告（未検証）: r9 = tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts。r9:89 A — 新規提案内Taskと依存を既存Taskとして読まず受理する動作。呼出し配列のassertは振る舞いと結び付く。
- 報告（未検証）: r9:112 A — 重複ID、自己依存、循環の3入力それぞれにinput-invalid、かつreader呼出しなしを検証。
- 報告（未検証）: r9:157 A — 内部依存を除く既存外部依存の読取りと受理、外国Project依存の拒否、欠落依存のnot-foundを検証。
- 報告（未検証）: r9:211 A — 既存Task Plan更新時、Planに加え既存Taskと依存Taskの再読取りを検証。読取り順assertを含むが更新時の所有境界も検証対象。
- 報告（未検証）: d0 = tests/unit/awop-04-04-d0-explore-execution-result.test.ts。d0:218 A — read-only Explore commandと構造化resultの正常出力、trace、evidence、write候補、commit/push不存在を検証。freezeのassertも同居。
- 報告（未検証）: d0:255 A — 不正Task種別、解放Claim、完了Execution、不一致履歴を拒否。
- 報告（未検証）: d0:293 A — 承認scope外のread、Claim不一致、外国Contract、readOnly=false、writeScopeを拒否。
- 報告（未検証）: d0:320 A — command identity不一致を1登録テスト内で13回検証。パラメータ section.field=value: taskPlan.projectId=other-project、taskContractVersion.projectId=other-project、execution.projectId=other-project、claim.projectId=other-project、execution.taskId=other-task、claim.taskId=other-task、task.taskPlanId=other-plan、taskPlan.approvedContractVersionId=other-contract、execution.contractVersionId=other-contract、execution.claimId=other-claim、execution.runnerId=other-runner、execution.restoreGeneration=5、task.assigneeUserId=other-user。各assertは汎用Errorを期待。
- 報告（未検証）: d0:343 A — completion evidence不足、read scope拡大、禁止領域のwrite候補、不正evidence、古いexecution ID、重複evidence IDをそれぞれ対応コードで拒否。
- 報告（未検証）: d0:389 A — command/result trace不一致の14パラメータを1登録テスト内で検証: task.projectId=other-project、task.taskId=other-task、task.taskPlanId=other-plan、task.version=3、execution.projectId=other-project、execution.taskId=other-task、execution.executionId=other-execution、execution.contractVersionId=other-contract、execution.attemptNumber=2、execution.version=2、taskContractVersion.projectId=other-project、taskContractVersion.contractVersionId=other-contract、taskContractVersion.versionNumber=2、taskContractVersion.contentDigest=other-digest。各々trace-mismatchとfield未設定を検証。
- 報告（未検証）: d0:419 A — optional execution fieldsの全省略を受理し、各不一致をtrace-mismatch/field=executionで拒否。1登録テスト内のパラメータ: claimId=other-claim、runnerId=other-runner、runnerSessionId=other-session、restoreGeneration=5、status=STARTING、internalStage=FINALIZING。
- 報告（未検証）: d0:445 A — unknownsとunconfirmedItemsの同時指定、changeSet、readOnly=falseを別々のエラーで拒否。
- 報告（未検証）: d0:465 U — factsが空文字配列またはlengthアクセス時例外のProxyという2反復でoutcomeコードおよびthrow APIのエラーを検証。入力防御として意味はあるが、Proxy例外の互換契約・代替との関係は未確認。
- 報告（未検証）: d0:484 U — 変動するlength、呼び出し禁止メソッド、要素accessor、上限256/257、ownKeys例外、descriptor例外を検証。資源制限と不信入力保護の価値はあるが、Proxyやfreeze関連を含む全assertの正式契約および代替を確認できていない。
- 報告（未検証）: 仕様根拠: requirements/03-request-contract.md:197 はRunnerのread-only計画提案とServer側検証を要求し、requirements/04-workflow.md:120-138 はExploreの読み取り範囲・書き込み候補・Evidence整理とread-only条件を規定する。これらは個別assertの完全な一意性を証明しない。
- 報告（未検証）: 静的宣言数とruntime登録数はそれぞれ r8 3/3、r9 4/4、d0 10/10。d0:320,389,419,465 のループは test() 内の反復であり、独立した登録ケースではない。d0:484 の Array.from 256/257 もデータ生成であってtest登録ではない。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は提示された前提。現在HEADや後続変更は読み取り可能なgitコマンドツールがなく独立検証できていない。

## Follow-up

- A判定の厳密な一意性、およびU 2件について、対象以外の同一境界テストと正式Ticketを追加照合する。BまたはEへの変更には入力、観測結果、検出できる故障が一致する具体的な代替テストを特定する。
- 現在のHEADが基準commitと一致することを、読み取り専用のgit確認が可能な環境で確認する。
