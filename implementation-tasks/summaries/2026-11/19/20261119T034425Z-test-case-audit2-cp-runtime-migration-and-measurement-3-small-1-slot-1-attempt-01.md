# test-case-audit2-cp-runtime-migration-and-measurement-3-small-1 実行Summary

- Task: test-case-audit2-cp-runtime-migration-and-measurement-3-small-1
- Worker: slot-1
- Attempt: f4ad85ea-0ff0-4793-a4fd-3ab8f1595716
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:44:25.270Z

## 実行結果

指定された21宣言を固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で照合した。復元とSafety Workerの現行経路に必要な検証は維持し、実行経路のない運用計測の単体ケースと重複・無効なケースは削除可能と判断した。計測機能の本番接続時には、その接続に沿った検証が必要。ファイル変更、テスト実行、外部接続、DB操作は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認。
- CASE|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts|11|残す|WAITINGと旧世代INVALIDATEDの再開可否を誤ると、安全な再開が止まるか不適切なExecutionが再開候補になる。|src/control-server/task-assignment/waiting-execution-mode.ts:4、src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:316、src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:348: 静的照合
- CASE|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts|106|残す|復元時に実行中TaskをWAITINGへ移し旧Executionを失効できなければ、復元後の安全な再開を阻害する。WAITING済みTaskを使う近接integrationとは初期状態が異なる。|src/control-server/backup/backup-restore.ts:338、src/control-server/task-assignment/task-state-repository.ts:1320、spec:requirements/12-acceptance-scenarios.md:227、tests/integration/awop-06-08-resume-priority-execution.test.ts:542: 静的照合
- CASE|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts|158|削除可|現行世代を除外する条件は重要だが、fakeのfindManyは製品から渡されたwhereを見ず固定条件で空配列を返すため、製品の世代フィルタが壊れてもこのケースは検出できない。停止済みExecutionも入力していない。実際のSQL選択を検証するなら別途DB境界のケースが必要。|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts:44、src/control-server/task-assignment/task-state-repository.ts:1255: 静的照合
- CASE|tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts|192|統合後削除可|復元前からWAITINGのTaskでは待機理由を維持し旧Executionだけ失効する必要がある。近接DBテストは理由・Task version・失効状態を確認するが、このケースのExecution versionとfinishedAtは確認していないため、削除前にその2点をDBテストへ追加する。|src/control-server/task-assignment/task-state-repository.ts:1309、src/control-server/task-assignment/task-state-repository.ts:1341、tests/integration/awop-06-08-resume-priority-execution.test.ts:542、tests/integration/awop-06-08-resume-priority-execution.test.ts:1244: 静的照合
- CASE|tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts|11|削除可|5種類の計測値の変換を検証するが、固定HEADのsrcにはcreateOperationalMetricsの定義以外の呼出しがなく、現行製品からsinkに到達する入力がない。本番接続時は各信号と秒への変換を接続先で検証する必要がある。|src/control-server/observability/operational-metrics.ts:93、src/control-server/observability/operational-metrics.ts:97: 静的照合
- CASE|tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts|35|削除可|任意ラベルの拒否は計測接続時に重要だが、現行HEADでは計測アダプタに製品呼出しがなく、指定のproject名やtokenはテストからだけ入力される。接続時には外部由来ラベルがsinkへ流れないことを境界で検証する。|src/shared/metrics/safe-metrics.ts:95、src/control-server/observability/operational-metrics.ts:93: 静的照合
- CASE|tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts|50|削除可|ゼロ増分やNaN等の拒否を検証するが、現行製品から計測アダプタへの呼出しがなく、これらはテスト入力である。実計測を接続するときは不正値がsinkに渡らないことを接続境界で検証する。|src/control-server/observability/operational-metrics.ts:82、src/shared/metrics/safe-metrics.ts:135: 静的照合
- CASE|tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts|75|削除可|collectという名前のプロパティがないことでは、保持や収集処理の不存在を検証できない。現在のアダプタは未接続で、渡されたsinkへの記録も11行のケースで確認している。|src/control-server/observability/operational-metrics.ts:89、tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:11: 静的照合
- CASE|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts|43|削除可|未承認・不完全閾値の拒否は運用接続時に重要だが、固定HEADで評価器と閾値parserは製品から呼び出されていない。接続時には実際の設定入力について承認・完全性を検証する必要がある。|src/control-server/observability/operational-alerts.ts:162、src/control-server/observability/operational-alerts.ts:257: 静的照合
- CASE|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts|61|削除可|閾値超過、offline、Runbook対応を人工サンプルで検証するが、現行製品から評価器に到達する経路はない。監視接続時には実信号から通知先とRunbookまでを確認する必要がある。|src/control-server/observability/operational-alerts.ts:224、src/control-server/observability/operational-alerts.ts:241、src/control-server/observability/operational-alerts.ts:257: 静的照合
- CASE|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts|109|削除可|増分を累積値として誤評価すると誤通知や見逃しが生じるが、評価器と集計器はいずれも現行製品経路に未接続。接続時は実際の増分から累積閾値までを検証する必要がある。|src/control-server/observability/operational-alerts.ts:187、src/control-server/observability/operational-alerts.ts:208、tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:65: 静的照合
- CASE|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts|139|削除可|閾値未満とNaNの人工サンプルを評価するが、評価器は現行製品に未接続。接続後は実際の測定境界で未満値と不正値を検証する必要がある。|src/control-server/observability/operational-alerts.ts:187、src/control-server/observability/operational-alerts.ts:224: 静的照合
- CASE|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts|163|削除可|collectとsendという名前のプロパティがないだけでは、保持や外部送信の不存在を証明できない。現行の評価器は製品に未接続。|src/control-server/observability/operational-alerts.ts:253、src/control-server/observability/operational-alerts.ts:276: 静的照合
- CASE|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts|65,99|削除可|retryとstaleの増分を累積して閾値到達時に通知する検証だが、集計器と評価器の製品呼出しはなく、現行では人工入力のみ。監視へ接続する際には両系列それぞれについて閾値未満と到達を実入力経路で検証する必要がある。|src/control-server/observability/operational-counter-aggregation.ts:171、src/control-server/observability/operational-alerts.ts:268: 静的照合
- CASE|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts|122|削除可|異なるラベル系列の混算は誤通知につながるが、集計器に現行製品の入力がない。接続時には実際の系列単位での集計と空入力を検証する必要がある。|src/control-server/observability/operational-counter-aggregation.ts:133、src/control-server/observability/operational-counter-aggregation.ts:171: 静的照合
- CASE|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts|145|削除可|不正増分、累積値の誤投入、危険なラベルを拒否するケースだが、いずれも未接続集計器への人工入力である。実際の入力元を接続する際は、その境界に合わせて拒否を検証する。|src/control-server/observability/operational-counter-aggregation.ts:113、src/control-server/observability/operational-counter-aggregation.ts:171: 静的照合
- CASE|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts|183|削除可|getter例外、検証順序、不正累積値のエラー正規化を検証するが、現行製品からこの集計器に到達する入力はない。特にthrowするgetterは提示された経路ではテスト専用入力である。|src/control-server/observability/operational-counter-aggregation.ts:65、src/control-server/observability/operational-counter-aggregation.ts:113、src/control-server/observability/operational-counter-aggregation.ts:144: 静的照合
- CASE|tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts|203|削除可|未承認と余分な閾値の2入力は43行のテストと同じparserを通る。43行も現行製品に未接続のため削除可と判断したが、将来接続する際には設定境界で両条件を確認する。|tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts:43、src/control-server/observability/operational-alerts.ts:261: 静的照合
- CASE|tests/unit/awop-10-08-safety-worker-runtime.test.ts|11|残す|Safety処理のバッチサイズと同時実行数が崩れると、資源を使い過ぎるか受付済み安全操作の処理が滞る。1件の失敗後も残りを試行することも確認しており、単なるQueue受付テストでは代替できない。|src/auth/server-runtime-owner.ts:175、src/auth/server-runtime-owner.ts:193、src/auth/server-runtime-owner.ts:677、spec:requirements/13-decisions.md:143: 静的照合
- CASE|tests/unit/awop-10-08-safety-worker-runtime.test.ts|74|残す|起動直後のclaimが長時間待機すると、最初のバッチをawaitする実装ではruntime起動自体が止まる。11行は処理完了を待つケースで、この起動時の非同期性を検証しない。|src/auth/server-runtime-owner.ts:224、src/auth/server-runtime-owner.ts:684、tests/unit/awop-10-08-safety-worker-runtime.test.ts:61: 静的照合

## Findings

- 報告（未検証）: 計測関連の削除可は、固定HEADのsrc内で各アダプタ・評価器・集計器に製品呼出しがない現状に基づく。計測や通知が本番で動作していることの確認ではない。
- 報告（未検証）: 復元テスト158行は重要な世代選択を守っているように見えるが、fakeが製品の検索条件を無視するため、その退行に対する実効性がない。
- 報告（未検証）: 復元テスト192行を削除する場合は、既存DB integrationにExecutionのversionとfinishedAtの確認を先に追加する必要がある。

## Follow-up

- なし
