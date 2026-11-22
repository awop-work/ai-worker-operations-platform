# test-case-audit2-cp-immediate-deletion-23 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-23
- Worker: slot-3
- Attempt: d9b07135-a555-4c0e-8b9b-5316edf41c09
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:46:14.200Z

## 実行結果

指定コミットがHEADであることと旧台帳の30宣言を確認した。宣言本体と一部の代替・実装・CIを静的に照合したが、全件について実装経路と代替の実行入口まで確認し切れなかったため、根拠が不足するものは未判定とした。ファイル変更、テスト実行、DB操作、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts|190|未判定|6世代での保持順と削除はintegrationでも観測するが、5世代だけの計画で削除候補が空の条件と通常実行入口の代替を確認できていない|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:199; tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:182; package.json:45: 静的照合
- CASE|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts|218|残す|6世代目の生成失敗時に最後の成功世代IDをg5として返すことを確認する。候補のintegrationは保存集合と削除なしを確認するが返却IDを確認しない|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:239; tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:216; src/control-server/backup/backup-retention.ts:335: 静的照合
- CASE|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts|246|未判定|候補のintegrationは合成世代の失敗と削除候補空を確認するが、単体が確認する成功世代IDの順序まで同等か、実行入口を確認できていない|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:270; tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:243: 静的照合
- CASE|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts|326|残す|DB復元・削除・提供の順序に加えて返却された削除記録IDと提供Artifact IDを確認する。候補のintegrationは順序と本文を確認するが返却IDを比較しない|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:348; tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:279; src/control-server/backup/backup-retention.ts:676: 静的照合
- CASE|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts|465|未判定|getterが変化するfixtureで検証済みtokenが完了に渡ることを確認する。実際のsafety markerの呼出元で同じ不整合が発生し得るか、固定の代替を確認できていない|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:475; src/control-server/backup/backup-restore.ts:533: 静的照合
- CASE|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts|619|未判定|このassertionはdigestの形式のみを確認し、既知入力の正しいdigestは比較しない。実装はSHA-256を使うが、形式の回帰を捉える固定代替の有無と観測の必要性を確認できていない|tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:619; src/control-server/backup/backup-retention.ts:400; tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:282: 静的照合
- CASE|tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts|88|残す|現在世代4の条件付き更新と世代5の作成内容を確認する。実DBの成功ケースは結果と現在行を確認するが比較更新の条件を直接観測しない|tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:97; tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:275; src/control-server/persistence/generation-fence.ts:182: 静的照合
- CASE|tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts|211|未判定|4種類の名前をcallback値として同一の世代fenceに渡しており各transport自体は通らない。共通fenceの旧世代拒否を同じ入力条件で確認する固定代替と実行入口を確認し切れていない|tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:211; tests/unit/generation-fence.test.ts:105: 静的照合
- CASE|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts|192|残す|既存WAITING理由とTask versionを維持し、旧Executionの失効・version増分・finishedAtを確認する。候補の実DBテストに後者2点の同等観測は確認できていない|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts:219; tests/integration/awop-06-08-resume-priority-execution.test.ts:542; src/control-server/task-assignment/task-state-repository.ts:1309: 静的照合
- CASE|tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts|50|残す|増分0を拒否しsinkに記録しないこととNaNの拒否を確認する。隣接35行はラベル検証であり、これらの値とsink非呼出しを確認しない|tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:35; tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:50; src/control-server/observability/operational-metrics.ts:82: 静的照合
- CASE|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts|109|残す|raw stale counterを累積値として誤って評価しないことを確認する。候補R1のraw retry拒否だけではstale入力を代替できない|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts:109; tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:99; src/control-server/observability/operational-alerts.ts:257: 静的照合
- CASE|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts|183|残す|負の累積値の拒否を確認する。隣接145行は増分0や危険なラベルを扱い、同じ負の累積値を確認しない|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:145; tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:198; src/control-server/observability/operational-counter-aggregation.ts:144: 静的照合
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|79|残す|Caddy設定への全許可CIDRの直書きを検出する。54行は環境変数と認証の構造を確認するが全許可CIDRを拒否しない|tests/unit/awop-10-10-staging-https-config.test.ts:54; tests/unit/awop-10-10-staging-https-config.test.ts:79; deployment/staging/Caddyfile:46: 静的照合
- CASE|tests/unit/awop-10-11-staging-services-config.test.ts|174|未判定|RunbookのOS・PostgreSQL・PGDG文字列を検査するが、現在のサポート契約と実設定の対応、およびこの文字列検査の固有の必要性を確認できていない|tests/unit/awop-10-11-staging-services-config.test.ts:174; docs/dev/staging-services.md:1; .github/workflows/ci.yml:65: 静的照合
- CASE|tests/unit/awop-10-11-staging-services-config.test.ts|275|未判定|運用コマンドとログ方針の文言を検査するが、実コマンドの呼出しとRunbookの参照先を追えておらず、現行の固有観測の必要性を確認できていない|tests/unit/awop-10-11-staging-services-config.test.ts:275; docs/dev/staging-services.md:1: 静的照合
- CASE|tests/unit/awop-repository-branch-verification.test.ts|106,124|残す|親宣言と子宣言が共に必要であり、両phaseの401・403・404で返却分類、redirect禁止、余分なfetch・本文読取りの有無を検査する。getter回数以外の観測を同じ入力で維持する固定代替は未確認|tests/unit/awop-repository-branch-verification.test.ts:106; tests/unit/awop-repository-branch-verification.test.ts:124; src/control-server/persistence/repository-ownership/github-branch-verification.ts:37: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|258|残す|成功したapprovalの実IDがCLIとHTTP応答に反映され、replayでも一致することを確認する。候補393行の成功HTTP応答と返却IDの同等観測は確認できていない|tests/unit/cli-chat-intake.test.ts:299; tests/unit/cli-chat-intake.test.ts:303; tests/unit/cli-chat-intake.test.ts:393: 静的照合
- CASE|tests/unit/cli-chat-intake.test.ts|569|残す|認証・入力・Sessionの偽造causeを安全な503へ変換する。241行は別の依存例外を扱い、597行は直接コードのHTTP分類を扱うため同じ偽造入力を代替しない|tests/unit/cli-chat-intake.test.ts:241; tests/unit/cli-chat-intake.test.ts:586; tests/unit/cli-chat-intake.test.ts:597; src/app/api/runner/v1/conversation/route-support.ts:21: 静的照合
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts|31|残す|Project上限拒否時のretryAtを確認する。候補の実DBテストでProject拒否の時刻を同じ条件で確認する観測は未確認|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts:31; tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:539; src/control-server/task-assignment/queue/queue-admission.ts:559: 静的照合
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|81|残す|投入・引渡し・復旧時のlive counterと別queueの独立性を確認する。215行は復旧時のsafetyUnitsを確認するが、同じ複合状態と別queueの独立性を確認しない|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:81; tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:215; src/control-server/task-assignment/queue/queue-repository.ts:792: 静的照合
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|120|未判定|メモリqueueで複数Projectの公平順と同一ProjectのFIFOを確認する。候補の永続dispatchが同一条件と順序を観測し、同じ実行入口で有効か確認できていない|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:120; tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:924; .github/workflows/ci.yml:87: 静的照合
- CASE|tests/unit/generation-fence.test.ts|37|未判定|現在世代一致の成功と検索条件を確認する。90行付近のwithGenerationFence成功も同じassertCurrentGenerationを通る可能性があるが、実装経路と検索条件の同等性を確認できていない|tests/unit/generation-fence.test.ts:37; tests/unit/generation-fence.test.ts:87; src/control-server/persistence/generation-fence.ts:221: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|453|残す|Membership作成例外時に内部情報を出さずInviteをPENDINGに戻す。実DBのAudit失敗ケースは別の失敗位置であり、同じMembership例外の観測を確認できていない|tests/unit/invite-acceptance.test.ts:453; tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:144; src/control-server/invite/invite-acceptance.ts:343: 静的照合
- CASE|tests/unit/invite-repository.test.ts|431|残す|期限と同時刻のacceptでnullを返し、PENDINGとversionを変更しない。候補254行で確認した期限境界はtoken readの404であり同じaccept操作ではない|tests/unit/invite-repository.test.ts:431; tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:254; src/control-server/persistence/invite-repository.ts:553: 静的照合
- CASE|tests/unit/invite-repository.test.ts|457|未判定|同時acceptの勝者数とProject・version・期限の更新条件を確認する。実DB側が同じ条件の欠落を検出できるか、全候補の本体を確認できていない|tests/unit/invite-repository.test.ts:457; tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:194; src/control-server/persistence/invite-repository.ts:553: 静的照合
- CASE|tests/unit/invite-repository.test.ts|485|未判定|メール正規化、複数の不正入力、issue/readでの拒否と書込みなしを確認する。実際の呼出元と固定代替の入力範囲を照合し切れていない|tests/unit/invite-repository.test.ts:485; tests/unit/invite-repository.test.ts:299; src/control-server/persistence/invite-repository.ts:272: 静的照合
- CASE|tests/unit/invite-repository.test.ts|507|未判定|hashとversionの境界をhelperで確認する。各helperの製品呼出元および境界入力を同じ入口で検査する固定代替を確認できていない|tests/unit/invite-repository.test.ts:507; tests/unit/invite-repository.test.ts:569; src/control-server/persistence/invite-repository.ts:293: 静的照合
- CASE|tests/unit/invite-repository.test.ts|657|未判定|後段acceptのProxy入力拒否で先行revokeが巻き戻ることを確認する。異常なdescriptor取得順の製品到達可能性と、通常入力の後段拒否で同じrollbackを観測する固定代替を確認できていない|tests/unit/invite-repository.test.ts:657; tests/unit/invite-repository.test.ts:708; src/control-server/persistence/invite-repository.ts:521: 静的照合
- CASE|tests/unit/map-snapshot-confirmed-evidence.test.ts|93|残す|適用先の検索で根拠が見つからないときに例外と作成なしを確認する。fakeは検索条件の正しさを検証しないが、根拠不在の拒否自体が失われた場合を検出し、同じ無根拠入力の固定代替は未確認|tests/unit/map-snapshot-confirmed-evidence.test.ts:93; src/control-server/persistence/map-snapshot-confirmed-evidence.ts:74; src/control-server/persistence/map-change-set-apply-repository.ts:1403: 静的照合

## Findings

- 報告（未検証）: 旧台帳は統合後の条件を示していたが、現状の候補テストにその観測が既に存在することまでは示していない。
- 報告（未検証）: 上記の「残す」は、対象宣言が確認する固有の故障を現行の候補で置き換えられることを確認できなかった判定であり、全リポジトリで重複が存在しないことを証明したものではない。
- 報告（未検証）: 未判定の項目を削除可と扱うための根拠は得られていない。

## Follow-up

- 未判定の各宣言について、記載した不足証拠を読み取り専用で照合し、固定代替の入力・観測・通常実行入口まで確認する。
