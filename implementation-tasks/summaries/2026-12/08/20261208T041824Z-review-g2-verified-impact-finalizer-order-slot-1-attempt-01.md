# review-g2-verified-impact-finalizer-order 実行Summary

- Task: review-g2-verified-impact-finalizer-order
- Worker: slot-1
- Attempt: 5ea1d305-9a0b-4455-b8cf-2e2115fc361e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T04:18:24.771Z

## 実行結果

既存Rust試験はVerified ImpactとSnapshotの保存、および別fixtureでのFinalizer受付・再送を検査しているが、同じSnapshotを生成から自動Finalizer配信まで通した順序の実DB証明は確認できなかった。追加するなら既存HTTP試験のSnapshot保存直後に自動継続を接続するのが最小である。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・Git履歴・既存実行記録の照合: 完了。制約に従い試験実行、DB操作、外部接続、ファイル編集は行っていない。

## Findings

- 報告（未検証）: 版の関係: 固定版90c0bd4084102aadb1cf625624272f2c7720005dは現HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8の祖先で、その間に8コミットある。作業ツリーには未コミット変更があり、対象のbrowser_auth_http.rsとrunner_finalizer_automatic_test.rsも変更されている。固定版にもSnapshot保存を調べるsaved_impactと自動Finalizer試験は存在するが、現行作業ツリーの追加箇所や実行結果を固定版そのものの結果とは扱えない。
- 報告（未検証）: 旧ケース: tests/integration/awop-04-13-result-continuation.test.ts:327では、Evaluator PASS後にPLANNED ImpactだけではSnapshotと保留証拠が作られず、Impact受理後にSnapshotが確定した状態でcallerが呼ばれることを検査する。MapをSUPERSEDEDにした間はcallerに到達せず、例外・拒否後の再送、成功後の重複配送防止を同一fixtureで検査する。
- 報告（未検証）: Snapshot確定と結果再送: crates/awop-control-plane/tests/browser_auth_http.rs:7430付近からの認証付き結果経路は、Evaluator受理時にImpact Review命令1件・Snapshot 0件、続くReview結果でCONFIRMEDなVerified Impact 2件、DRAFT 1件、ACTIVE Snapshot 1件、REVIEW状態を確認する。同一Review結果の再送後も保存状態が同一である。固定版にもこの検査が存在する。implementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-C1/20261208T040832Z-coordinator-rust-workflow-continuation-atomicity.mdには、追加検査を含む専用PostgreSQLでの当該HTTP試験成功が記録されている。ただしその記録だけで現作業ツリー全体の同一性や現時点の再実行成功までは確認できない。
- 報告（未検証）: Finalizer受付・保留・再送: crates/awop-control-plane/src/runner_finalizer_automatic_test.rs:244,409の実DB試験は、保存済みSnapshotをコピーし保留Evidence等をfixtureとして準備する。自動受付の同時再送が同じWAITINGとCOMMIT操作を返し、各段階の結果再送がACCEPTEDからDUPLICATEとなり、最終的にCOMMIT・PUSH・DRAFT_PRが各1件DELIVEREDとなることを検査する。同ファイルの試験はignore付きであり、今回確認した記録からその試験の実行成功は断定できない。
- 報告（未検証）: 状態変化後の拒否: 同自動Finalizer試験は入力中のcontentIdentifier、Contract version、Verified Impact versionの不一致や無効Snapshotを拒否し、保存行が変わらないことを検査する。一方、旧ケースのように生成済みVerified ImpactのMap状態をDB上で変更した後、同じ保留継続の自動配送が拒否される経路は、このfixture試験だけでは立証されない。crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:488は現在のSnapshot fenceを確認してからqueue::advanceへ進む。
- 報告（未検証）: 共通接続の不足: crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:259はSnapshotとTASK_WORKFLOW_FINALIZER_PENDINGを同じtransactionに保存する。既存HTTP試験は保存後のSnapshotを確認するが、その同じデータから自動recoveryがFinalizerを受け付けることは検査していない。独立したFinalizer fixtureの成功を、この接続やコミット後の順序の実測に置き換えることはできない。docs/migrations/rust/feature-inventory.md:141にも旧ゲート維持が記録されている。

## Follow-up

- 提案: browser_auth_http.rs:7550付近のsaved_impact確認直後に、同じtask・execution・snapshot・pending Evidenceを使って本番の自動Finalizer recoveryを進める実DB検査を追加する。別接続からACTIVE Snapshot、Verified Impactとpending Evidenceの対応を確認した後、同じsnapshot_idのCOMMIT命令がWAITINGまたは受付済みで1件だけ存在することを確認する。これによりコミット済み保存と下流受付の接続を直接検証できる。
- 同じfixtureで配送前にMapをSUPERSEDEDへ変更し、recovery後も命令と配送済みEvidenceが増えないこと、CURRENTへ戻した後の再試行で受付され、さらに再送しても同一操作が1件であることを確認する。旧ケースの例外・拒否後の再送に相当する障害を追加する場合は、既存の自動Finalizer試験で既に検査する同時受付や各段階の重複結果処理を繰り返さず、保留からの復旧という接続点だけを対象にする。
- 自動Finalizer試験の過去の実行成功と必須CIへの組み込みは、指定された読み取り範囲内の記録だけでは確認できなかった。統合後の専用DB実行とCIでの採用確認が必要。
