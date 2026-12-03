# AWOP-10-07-R1: PR #24 Retry／Stale累積カウンタ契約と閾値Test

- 状態：DONE
- 優先度：P1
- 見積もり：3人日（親AWOP-10-07の標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §18.2、§18.6
- 対応AC：AWOP-10-07のMetrics／Alert、秘密非記録、Release Readiness
- 親チケット：AWOP-10-07
- 対象Ticket：AWOP-10-07-C0、AWOP-10-07-C1
- 対象PR：#24のレビュー指摘を実装するPR #25
- 依存：AWOP-10-07-C0、AWOP-10-07-C1、AWOP-13-07、PR #24レビュー指摘
- 所有Repository：`awop-control-plane`

## Coordinator開始判定（2026-09-14）

- AWOP-10-07-C0、AWOP-10-07-C1、AWOP-13-07は`DONE`で、PR #24は`main`へMerge済みである。
- PR #24の変更Path、既存Worktree、他の実行Ticketとの競合がなく、Write Scopeと検証範囲を`awop-control-plane`内で分離できることを確認した。
- 実監視Sink、業務Call Site、外部Alert接続、Productionの集計期間・閾値を対象外とするため、外部接続・Credential・本番Gateは不要である。
- 上記の依存、Gate、Scopeを確認したため、`READY`として初回Dispatchする。

## 目的

Retryとstale拒否のイベントを単発の増分値として扱うのか、Alert評価へ渡す累積値として扱うのかを開発用の契約として明確にする。同じ集計系列で`count=1`のイベントを3回受けたとき、承認済み閾値3のAlert評価へ累積値3を渡せることを、実監視経路へ接続せずに検証できるようにする。

## Write Scope

- `src/control-server/observability/operational-counter-aggregation.ts`（既存の安全な運用Metrics信号を、明示された集計系列内で累積値へ畳み込む純粋な開発用境界）
- `src/control-server/observability/operational-alerts.ts`（累積値を入力する閾値評価境界の型または最小契約変更だけを許可する。既存Sinkへの接続は行わない）
- `tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts`
- `tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts`（既存C1のcounter入力を累積契約へ合わせ、raw counterの迂回を回帰防止する）
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-07-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

実装時はこのRepository相対Pathの範囲だけを変更する。既存のQueue、Heartbeat、Retry、stale拒否、Storage業務処理への接続、既存の監視Sink、外部Alertサービス、DB／Migration、Alert配送、Runbook本文・Catalogは変更・追加しない。Production用の閾値、集計期間、保持期間を未承認のまま固定しない。Secret、Token、確認Code、Artifact本文、高Cardinality値をTest入力・Label・Logへ追加しない。

## 対象

- [x] Retryとstale拒否について、イベント増分値とAlert評価へ渡す累積値を別の契約として表現する
- [x] 明示された集計系列の境界を越えて値を混ぜず、暗黙のGlobal Counterを作らない
- [x] 累積値を既存の承認済み閾値評価へ渡す開発用境界を実装する
- [x] C0の安全なLabel制約とC1の承認済み閾値Version・fail-closed条件を維持する

## 対象外

- Queue、Heartbeat、Retry、stale拒否、Storage業務処理の実Call Site接続
- 既存Monitoring Sinkまたは外部Alertサービスへの接続
- DB、永続Counter、再起動後のCounter復元、Retention、分散Counter
- Productionの閾値、集計期間、Reset時刻、容量値の独断決定
- Runbook本文、Catalog、Route、Alert配送

## 受け入れ条件

- [x] 増分値と累積値の意味が型または明示的な契約で区別され、単発増分を累積値として誤ってAlert評価へ渡さない
- [x] 同じ集計系列でRetryの`1 + 1 + 1`を累積し、承認済み閾値3へ到達したときだけAlert評価が阻害Alertを返す
- [x] 同じ集計系列でstale拒否の`1 + 1 + 1`を累積し、承認済み閾値3へ到達したときだけAlert評価が阻害Alertを返す
- [x] `1 + 1`では閾値3に到達せず、異なる集計系列の値が相互に加算されない
- [x] 未設定・未承認・不整合な閾値Versionは既存C1と同じくfail-closedで拒否し、Production数値をDefaultへ埋め込まない
- [x] Secret、Token、確認Code、Artifact本文、高Cardinality値を集計Key、Label、Log、Errorへ含めない
- [x] 本番業務処理、監視Sink、外部Serviceへ接続せず、変更がWrite Scope内に限定される

## 検証

- [x] Retryの複数増分と閾値3のUnit Test
- [x] stale拒否の複数増分と閾値3のUnit Test
- [x] 閾値未到達、異なる集計系列、空入力、不正な増分値の否定Test
- [x] 未承認Version、不整合Threshold、Secret非記録の回帰Test
- [x] 対象PathのTypeScript検査、対象Lint、`git diff --check`

## 実装メモ

既存の運用Metrics信号と有限Labelを再利用し、独自Collectorや永続状態を追加しない。集計系列の境界は呼出し側から明示的に受け取り、Productionの時間窓・Reset・保持・重複排除方式はこのTicketで決めない。既存C1の閾値評価は、累積値を入力として受け取る契約を維持する。本番の業務Call Site、Monitoring Sink、Counter保持へ接続する作業は別の正式Follow-upとする。

## Coordinator受入記録（初回実装、2026-09-14）

- Worker-1 attempt-01の`completed` Report、Summary、実差分を確認し、変更PathがWrite Scope内の3Pathに限定されていることを確認した。
- Retry／staleのincrementとcumulativeの型分離、系列別集計、閾値3の到達、異系列混算防止、空入力・不正増分・累積値再投入・未承認／不整合閾値・unsafe labelの否定条件を確認した。
- 対象TypeScript、Targeted ESLint、Control Plane Test Build、C0／C1／R1専用Test 13/13、`git diff --check`が成功した。Repository全体checkとPR CIはPR側の確認へ委譲し、Production接続・外部Alert・業務Call Siteは対象外のままとしたため、R1を`DONE`として受入れた。

## PR #25レビュー修正の再開（2026-09-14）

- PR #25のレビューで、C0が出力するRetry／staleのraw counter `SafeMetricSample`を既存`evaluate(unknown)`が直接受理でき、累積集計を迂回して単発値を閾値評価できる不備を確認した。これは要件§18.2の再送・同一判定の整合性、および本Ticketの「増分値を累積値として誤ってAlert評価へ渡さない」に反するため、必須修正としてR1を`IN_PROGRESS`へ戻す。
- Retry／staleのraw counterは専用の累積契約だけをAlert評価へ渡し、Queue／Heartbeat／Storageのgauge入口は維持する。`evaluateCumulative()`は累積parserを直接通し、同じ契約を既存C1 Testでも検証する。
- 上記の回帰を既存C1 Testで確認する必要があるため、`tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts`をWrite Scopeへ正式に追加した。ProductionのCall Site、監視Sink、外部Alert、集計期間・保持・Resetは引き続き対象外とする。

## Coordinator受入記録（レビュー修正、2026-09-14）

- Worker-1 attempt-02の`completed` Reportを確認して`_collect AWOP-10-07-R1`を実行した。変更はWrite Scopeを補正した3Path（Alert境界、既存C1 Test、R1回帰Test）に限定されている。
- `evaluate()`がRetry／staleのraw counter `SafeMetricSample`を拒否し、`evaluateCumulative()`だけが累積parserを通して閾値評価すること、Queue／Heartbeat／Storageのgauge入口を維持することを実差分と回帰Testで確認した。
- 対象TypeScript検査、対象ESLint、Control Plane Test Build、C0／C1／R1専用Test 14/14、`git diff --check`が成功した。PR #25 Head `655839b`のCI run `34817166558`も通常チェックと全必須DBゲートを含めて成功したため、R1を再度`DONE`へ受入れ可能と判定する。
