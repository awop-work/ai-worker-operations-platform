# review-g2-finalizer-recovery-integrated-proof 実行Summary

- Task: review-g2-finalizer-recovery-integrated-proof
- Worker: slot-1
- Attempt: 68a9bb58-657d-4318-9ab4-f2a2e9df950a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T06:07:19.667Z

## 実行結果

現行Runnerソースでは、停止済みCheckpointから旧割当を照合し、完了済みPushを読取専用で観測してCONFIRMする呼出し経路を確認した。Runnerの実Git観測とControl Planeの認証付き実DB保存を一続きにする試験は、提示された既存証拠では未確認。

## 変更Path

- なし

## 検証

- 指定されたソース、Ticket、Summary、fixtureの静的確認: 実施。制約に従いコード・試験は実行せず、外部サービス、実DB、Git refには接続または操作していない。

## Findings

- 報告（未検証）: 観測事実: Runnerのcrates/awop-runner/src/runtime.rs:305-345は、復旧待ちの新規受領を閉じ、現在の登録とSessionを確認したうえでCheckpointを読み、TaskがWAITINGまたはREVIEWかつ停止済みならstopped_finalizer_slotからobserve_finalizerを呼ぶ。
- 報告（未検証）: 観測事実: crates/awop-runner/src/runtime/recovery_session.rs:201-293は、現在のCheckpoint・binding・旧Journal候補の不変性を繰り返し確認し、READ応答を旧Execution、旧Session、Commandへ束縛して停止済みWorktreeを開く。観測成功時のみCONFIRMし、RECORDEDまたはDUPLICATEの証拠IDを保存する。transport/finalizer.rs:105-180は新旧Sessionの相違、同一Restore Generation、Command digestと応答の旧割当一致を検証する。候補生成とCheckpoint内部の詳細な検証実装は指定読取範囲外のため、その全条件は独立に確認できない。
- 報告（未検証）: 観測事実: crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:340-353,365-405の復旧観測はObservationNetworkを使い、変更操作を拒否してGitのls-remote等に限定する。したがって、この観測経路は確定済みPushを再実行しない。失敗や未確定は成功としてCONFIRMしない。
- 報告（未検証）: 配布物と証拠の区別: specのimplementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C11-D1-R1/20261207T040703Z-coordinator-installed-finalizer-recovery.md:11-27によれば、署名済み0.2.4と同じソースの旧Rust版は停止済み旧割当の照合に到達せず、修正版は別のローカル作業コピーにある。修正版の隔離Git試験では参照読取のみで、応答喪失後の同一CONFIRM再送とDUPLICATE受領を確認したが、HTTPS応答は合成だった。現行の登録作業ツリーと署名済み配布物の同一性は、指定範囲の静的確認だけでは確定できない。specのdocs/migrations/rust/compatibility-matrix.md:167-169も署名済みRunnerとStagingの結合確認を未了としている。
- 報告（未検証）: 未検証の境界: Control Planeのcrates/awop-control-plane/src/runner_finalizer_queue_test.rs:472-515,550-577は、合成したPUSH観測を認証付きRouterへ送り、RECORDED後の同一CONFIRMが同一evidenceIdのDUPLICATEとなり、RECONCILIATION監査が1件、旧Command行が不変であることを検査する。ただしRunnerが実際に生成したREAD・観測・CONFIRMをこのDB経路へ接続した証拠ではない。DBのevidence行そのものが1件であることは、引用した検査だけでは確定しない。
- 報告（未検証）: 提案: 新規Git書込みを伴わない合成結合試験では、既存のRunnerローカルGit観測fixtureで既に完了した参照を提示し、Runnerが生成するREADとCONFIRMをControl Planeのrunner_session::routesへ渡す。Control Plane側はcrates/awop-control-plane/tests/fixtures/finalizer_ci.sql:1-55の隔離fixtureとrunner_finalizer_queue_test.rs:612-655の認証付きRouterを再利用候補とする。旧割当を再発行せず、応答喪失を挟んだ同一CONFIRMのRECORDED／DUPLICATE、同じevidenceId、対象evidenceと監査の各1件、旧Command行不変、Git変更操作ゼロを確認する。実装や実行は今回行っていない。

## Follow-up

- 結合試験の実装時は、Runnerの既存ローカルGit試験入口とControl Plane Routerを接続できる具体的なテストハーネスを、追加の読取範囲を指定して確認する。
- 署名済み配布版とStagingを接続した受入確認は、別途対象と操作の許可を得て実施する。
