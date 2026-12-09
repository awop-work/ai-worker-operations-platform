# review-g1-acceptance-evidence-dec08 実行Summary

- Task: review-g1-acceptance-evidence-dec08
- Worker: slot-1
- Attempt: d6c7ddd1-4dce-4e1a-9b1b-444f5ab79499
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-08T03:28:34.031Z

## 実行結果

2026-12-08時点の記録では、StagingへのRust切替、署名済みRunnerの導入・接続、初期解析の静的下書き保存は確認済みです。一般Task実行、稼働中Codexの切断停止、FinalizerのStaging実機再現は第2フェーズです。G1の試験専用Transportには局所契約証拠がありますが、現行署名済みRunnerとStagingを結ぶ通しの証拠は確認できませんでした。Worktree・判断待ち・Checkpointの個別の既存Rust証拠については指定範囲内で網羅的に照合できていないため、残項目の確定は部分報告とします。

## 変更Path

- なし

## 検証

- 指定された互換性マトリクス、Ticketおよび対象Summaryの読み取り照合: 実測・試験再実行・外部接続・DB操作・ファイル変更は行っていません。対象Summaryの全件照合には至っていません。

## Findings

- 報告（未検証）: 成立：2026-12-07の配布記録ではControl Plane ecd2b5c7のStaging稼働、処理排出、受付再開、Migration追加0件を確認。2026-12-08の棚卸しではアーカイブ86ファイルとMigration SQL 81件が一致しています。Web 68adf446の稼働とProtocol c0fc610への統一も記録済みです。根拠：docs/migrations/rust/compatibility-matrix.md、implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261207T223344Z-coordinator-current-release-inventory.md。
- 報告（未検証）: 成立：2026-12-08、公証済みRunner 0.2.7（5375901と同一Git tree）を導入し、既存登録でStagingへ再接続。初期解析の割当を受領し、静的下書き1件の保存とWeb表示を確認しています。意味提案の起動条件は満たしていません。根拠：implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md、同ディレクトリの20261208T022245Z-coordinator-staging-draft-web-acceptance.md。
- 報告（未検証）: 成立する範囲：2026-11-27のローカル混在試験では旧版・RustのControl PlaneとRunnerの4構成でTask受領、結果再送、取消しの受渡し、Session再接続を確認。Git操作結果は合成で、各構成1回です。2026-12-07の照合は受領・Lease照会・結果返送・取消し・再接続の隔離試験を各契約の証拠として採用しています。これらは現行Stagingと署名済み0.2.7による一連の実機試験を意味しません。根拠：docs/migrations/rust/compatibility-matrix.md。
- 報告（未検証）: 新規実測が必要：旧試験専用TransportのStaging通し経路について、現行の署名済みRunnerとControl Planeで受領・実行直前Lease照会・結果返送・取消し・処理後の再接続を一連で確認した証拠は見つかっていません。2026-12-07の0.2.4の記録では試験入口とHostは存在した一方、Stagingの固定配信と固定コマンドが撤去され、5条件を実行できる検証経路がありませんでした。この0.2.4の観察を0.2.7そのものの検証結果とは扱いません。根拠：implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-11/20261207T053245Z-coordinator-rust-runner-release-test-entry.md、docs/migrations/rust/compatibility-matrix.md。
- 報告（未検証）: 未解決：限定TaskのWorktree紐付け、判断待ちの保存・通知と明示回答、通常Checkpointの停止・保存と新Executionでの再開はG1の確認対象です。マトリクスは局所試験の再利用を指示していますが、今回読めた証拠だけでは各項目のRust局所証拠と現行版への対応を個別に確定できません。根拠：docs/migrations/rust/compatibility-matrix.md。
- 報告（未検証）: 対象外・第2フェーズ：2026-12-08の判断で通常起動の一般Task実行、実行中Codexの切断連動停止と再接続後通知、FinalizerのStaging実機通し試験を移しています。旧版にあった初期解析のセッション照合、重複防止、保存済み結果の再送はG1に残り、0.2.7取り込み後のCIと隔離試験の記録があります。Finalizerも局所HTTPS・隔離DB証拠を再利用できます。根拠：docs/migrations/rust/compatibility-matrix.md、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T023016Z-coordinator-ts-analysis-stop-scope.md。
- 報告（未検証）: 対象外：公開Stagingを旧TypeScript Control Planeへ戻す試験と旧アーカイブ確保は2026-11-30にG1・G2から除外。未準備の実S3を使う削除後復元検証も今回のG1対象外です。隔離DBでのRust→旧版→Rustの切替は2026-11-29に記録されています。根拠：docs/migrations/rust/compatibility-matrix.md。
- 報告（未検証）: 成立する測定範囲：2026-12-08の同一Mac・専用PostgreSQL・ループバックHTTPのQueue中央値は旧7712161が53 ms、Rust ecd2b5c7が4 ms。共通CI由来のDB検査2ケースは各3回の中央値が旧855.98 ms、Rust 701.25 msですが、呼出し経路は異なり、依存取得・ビルド・CI全ジョブは含みません。終了済みCIの所要時間も実行機や内容が異なるため、全CIの同条件比較としては成立しません。根拠：implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T030510Z-coordinator-queue-loopback-comparison.md、同ディレクトリの20261208T032527Z-coordinator-matched-ci-database-cases.md。

## Follow-up

- 指定範囲の残る対象Summaryを照合し、Worktree、判断待ち、Checkpointそれぞれについて既存Rust証拠の対象版と、通し試験で不足する条件を確定する。
