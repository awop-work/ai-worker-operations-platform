# review-g1-awop-05-11-transport-scenarios-dec08 実行Summary

- Task: review-g1-awop-05-11-transport-scenarios-dec08
- Worker: slot-1
- Attempt: ebe04e5f-de09-4ae2-a9b7-93d0169ce13a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T11:18:14.470Z

## 実行結果

5操作それぞれに既存の局所証拠はあるが、署名済みRust Runner 0.2.7と対象Control Planeを組み合わせた試験専用Transportの一連の実測は確認できない。各操作の証拠を同一の導入済み製品の成功として扱うことはできない。

## 変更Path

- なし

## 検証

- git rev-parse 0b07d9d^{tree}; git log -1 --format='%H %T %s' 5375901: Runner配布元commit 5375901のtreeが0b07d9d374c45b63e760425b3c3504a01dc19d16であることを確認。現在のHEADは別treeで、作業ツリーには多数の未コミット差分がある。
- 固定Runner treeのgit show・git grep、および指定Ticket、互換性マトリクス、過去Summaryの読み取り: テスト、外部接続、ファイル変更は行っていない。Control Plane tree ce546746は指定範囲内の過去レビュー記録で確認し、今回そのGit objectを直接検証していない。

## Findings

- 報告（未検証）: 共通の版と実行根拠: Runner 0.2.7の配布元5375901はtree 0b07d9d。implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.mdはPR #75の同一treeでRust・既存テストが成功したと記録し、固定treeの.github/workflows/ci.ymlはcargo test --locked --workspaceを指定する。以下のRunner単体テストはその対象として照合できるが、個々のテスト名を含むCIログは今回確認していない。
- 報告（未検証）: Claim: crates/awop-runner/src/runtime/commands.rsのclaim_receipt_requires_local_readiness_and_preserves_checked_identityは、準備未完了時はHTTP呼び出し0件、準備完了時はTaskの元のJSONと照合済みscopeを保持することをassertする。Runner tree 0b07d9dの単体試験であり、上記の同一treeのCI成功記録がある。独立した混在HTTP試験では初回ACCEPTEDと再送DUPLICATEが同じExecutionを指すが、その試験を0b07d9dで実行した証拠は確認できない（docs/migrations/rust/compatibility-matrix.mdの「Control Plane と Runner の混在検証」）。
- 報告（未検証）: Lease check: crates/awop-runner/src/transport/lease_check.rsのproof_matches_exact_command_payload_and_monotonic_deadline、およびrejects_stale_or_mismatched_proof_even_when_http_succeedsは、対象payloadと期限の照合、HTTP成功でも不一致証拠を拒否することを検証する。Runner tree 0b07d9dの単体試験で、同一treeのCI成功記録がある。Fake HTTPによる証拠であり、導入済みRunnerから対象Control Planeへの実行直前照会を示さない。
- 報告（未検証）: Result／replay: crates/awop-runner/src/transport/message.rsのtask_result_requires_exact_durable_replay_and_current_sessionは保存済み結果の正確な再送と現行sessionを検査する。Runner tree 0b07d9dの単体試験で、同一treeのCI成功記録がある。別の混在HTTPS試験は同じ結果の2回送信後にFAILEDが1件だけ保存されたと記録するが、0b07d9dとce546746の組合せで実行した証拠ではない。
- 報告（未検証）: Cancellation: crates/awop-runner/src/transport/message.rsのtransport_cancel_ingressは正しい取消しを受理し、異なるscope、旧session、旧generationなどを拒否する。Runner tree 0b07d9dの単体試験で、同一treeのCI成功記録がある。混在HTTPS試験ではTaskがCANCELEDとなり再取得キューが空になったが、Git操作結果は合成データで、対象導入版での実行中Task取消しを示さない。
- 報告（未検証）: Reconnect: crates/awop-runner/src/recovery/reconnect.rsのrecovery_evidence_requires_explicit_cancel_or_a_correlated_new_executionは再開に必要な証拠を検査する。Runner tree 0b07d9dの単体試験で、同一treeのCI成功記録がある。独立した混在HTTPS試験では再接続後に旧sessionがCLOSEDとなり旧sessionの取得がHTTP 401となったが、対象版のTask処理後の導入済みRunnerによる再接続を証明しない。
- 報告（未検証）: 正式範囲: implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.mdはDONEを試験専用Transportに限定し通常Runnerの一般Task受領をDISABLEDとしている。互換性マトリクスは2026-12-08の決定として一般Task実行を第2フェーズに置き、G1では既存試験専用経路の5操作の互換性を確認すると記載する。旧AWOP-05-11の署名済みinstalled Runner・実TLS・Next.js・試験VMの成功は現行Rust候補への同一版証拠ではない。
- 報告（未検証）: 未確認の最小単位: Runner 0.2.7の試験専用経路と対象Rust Control Planeを組み合わせ、Claim、実行直前Lease check、resultとreplay、cancel、処理後reconnectを対応付けた既存の成功記録。特に5操作を同じ導入済み候補の一連の実行に結び付ける証拠がない。ce546746で各操作が実行されたことも今回の指定証拠からは確認できない。これは単一操作の失敗を意味しない。

## Follow-up

- 追加試験やStaging workloadを起こさず、存在する場合は該当する固定版のCIログまたは既存試験専用Transport実行記録を提示し、5操作とRunner／Control Planeのtreeを照合する。記録が存在しない場合は組合せの実機確認を未完了として扱う。
