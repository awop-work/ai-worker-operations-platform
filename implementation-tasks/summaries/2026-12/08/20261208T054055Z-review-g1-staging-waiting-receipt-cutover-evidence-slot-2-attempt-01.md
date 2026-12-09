# review-g1-staging-waiting-receipt-cutover-evidence 実行Summary

- Task: review-g1-staging-waiting-receipt-cutover-evidence
- Worker: slot-2
- Attempt: 1bee63ce-9fb0-443a-b4a5-39d12a82735e
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-08T05:40:55.437Z

## 実行結果

指定された12月5〜7日の記録では、実Stagingで非空の受付済み処理またはWAITING項目が切替をまたいで保持されたことを、同一レコードの前後比較と旧Controller停止・新Controller readinessの両条件を合わせて証明できない。

## 変更Path

- なし

## 検証

- 指定された配布記録、compatibility-matrix.md、remote-deploy.shの読み取り照合: 完了。外部接続、試験実行、ファイル編集は行っていない。

## Findings

- 報告（未検証）: 【観測】12月5日の配布記録保存の報告は模擬ホストと記録照合の検証であり、実VPS配布は未確認。受付済みレコードの切替前後比較には使えない。参照: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261205T084534Z-coordinator-staging-receipt-acceptance.md。
- 報告（未検証）: 【観測】12月6日の7712161配布は受付停止、残処理・Leaseなし、HTTP起動確認と受付再開を報告する。RUNNER_PAUSEDの依頼は配布後に登録されており、この配布をまたいだ同一レコードの証拠ではない。旧Controllerの停止確認も個別には記載されていない。参照: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261206T044055Z-coordinator-staging-rust-deployment.md。12月6日の版・契約照合記録もレコード前後比較を含まない: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261206T150929Z-coordinator-staging-contract-revisions.md。
- 報告（未検証）: 【観測】12月7日の80a6048配布では排出対象が0件、新RustプロセスとループバックHealth、受付再開を確認したと報告される。既存依頼の受領と結果保存も別途報告されるが、対象IDの配布前後の照合と旧Controller停止の個別観測は記載されていない。その依頼が12月6日のWAITING依頼と同一かも、指定記録だけでは確定できない。参照: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261207T023245Z-coordinator-rust-staging-control-plane.md、docs/migrations/rust/compatibility-matrix.md:193、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261207T041240Z-coordinator-staging-conversation-success.md。
- 報告（未検証）: 【観測】12月7日の配布ツール改修記録は模擬VPSの検証であり、実VPSへの反映を後続としている。参照: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261207T011533Z-coordinator-rust-vps-deploy.md。
- 報告（未検証）: 【提案】次の正規配布では、既存の排出条件を満たす保持対象が自然に存在する場合、その種類、安定したID、状態、同一性と保持を判定する必要最小限の属性を受付停止・排出確認後に記録する。同一DBを対象に、新版起動後・受付再開前に同じIDと属性を再照合し、配布IDと時刻を結び付ける。対象が存在しなければ非空の保持は未検証と記録する。
- 報告（未検証）: 【提案】同じ配布の証拠に、旧プロセスの停止確認、新プロセスの配布版・起動確認、正常Healthと受付停止の維持、その後の受付再開を含める。現行手順は受付停止の応答とcheck-drain-localの成功を要求し、保留Migrationがあれば旧サービスをMigration前に停止する。参照: deployment/staging/remote-deploy.sh:1007、deployment/staging/remote-deploy.sh:1038、deployment/staging/remote-deploy.sh:1091。
- 報告（未検証）: 【未解決】処理中会話や委譲中・Runner受領済み初期解析は排出を妨げるため、これらを残して切り替える提案はできない。どの具体的なWAITING種別が現行排出検査で安全に保持可能かは、指定範囲だけでは確定できない。参照: docs/migrations/rust/compatibility-matrix.md:83。

## Follow-up

- なし
