# review-g1-cached-acceptance-remaining-20261209 実行Summary

- Task: review-g1-cached-acceptance-remaining-20261209
- Worker: slot-1
- Attempt: 320587fc-7976-44c5-a4cb-4be695fb38fb
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-09T01:40:41.192Z

## 実行結果

保存済み証拠から、M0以後の反映、Stagingで確認できた運転、性能比較の採用範囲を整理した。同一条件のCI全体時間は未確認。計画本文は指定された読取範囲に含まれないため、未チェック項目の原文と件数を直接確認できず、項目ごとの最終判定は部分的。

## 変更Path

- なし

## 検証

- 指定された移行資料と保存済みSummaryの読み取り・照合: 実施。新規計測、試験、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【M0以後の反映】配布時点のControl Plane ecd2b5c7、Web 68adf446、Runner 0.2.6のソースとProtocol固定先をM0と照合した記録がある。後続のRunner 0.2.7は配布元5375901とPR #75の検証済みtreeが一致する。Control Plane f9c1ecfは同treeのCI成功記録があるが、12月8日の記録では自動配布が待機中であり、その記録だけからVPSへの反映を断定できない。根拠: implementation-tasks/summaries/2026-12/08/20261208T004403Z-coordinator-g1-m0-deployed-delta.md、implementation-tasks/summaries/2026-12/08/20261208T103538Z-coordinator-g1-release-evidence-by-path.md。
- 報告（未検証）: 【Stagingの正常運転】Rustへの切替、受付再開、Health、署名済みRunnerの接続・認証付き一覧取得は記録済み。さらに0.2.7で通常の初期解析を行い、静的下書きの保存とWeb表示を確認している。意味提案の起動条件は満たしておらず、この実績から意味提案や全画面操作の実機成功は導けない。根拠: implementation-tasks/summaries/2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T022245Z-coordinator-staging-draft-web-acceptance.md。
- 報告（未検証）: 【試験専用経路】受領、直前Lease照会、結果返送・再送、取消し、再接続は旧新4構成の隔離HTTPS試験と、Runner 0.2.7・Control Plane f9c1ecf相当treeそれぞれのCIで裏付けられる。ただし、署名済み0.2.7と対象Control Planeを組み合わせた5操作の同一実行は記録されていない。局所契約の証拠として採用できる範囲と、導入済み両製品の通し実証との差は明記すべき。根拠: implementation-tasks/summaries/2026-12/08/20261208T113333Z-coordinator-g1-five-transport-contracts.md。
- 報告（未検証）: 【第2フェーズ・対象外】通常起動の一般Task実行、実Taskから復旧対象を生成するFinalizerのStaging通し試験、実行中Codexの切断連動停止と再接続後の通知は第2フェーズ。公開Stagingの旧TypeScriptへの切戻しと未準備の実S3を使う復元検証も今回の対象外。通常更新で待機項目を保持した実証は、依頼された追加受入条件ではない。根拠: docs/migrations/rust/compatibility-matrix.md:169、:175、:207、:281。
- 報告（未検証）: 【同条件のAPI・CPU・RSS・停止】同じVPSと隔離PostgreSQLで各版をウォームアップ後、Health APIを60回直列に呼んだ既存比較を採用できる。旧TS／Rustの中央値は1.762／0.276 ms、p95は3.156／0.383 ms、サーバーCPU時間は120／10 ms、直後RSSは204.85／16.15 MiB、停止は47／11 ms。これは当時計測した版のHealth経路・単一プロセスの結果で、業務API、Queue、現行版の本番負荷を示さない。根拠: implementation-tasks/summaries/2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md。
- 報告（未検証）: 【Queue・業務HTTP】同一Mac、専用PostgreSQL、合成入力、同じループバックHTTPクライアントの各12件では、Queue待ち中央値は旧TS 53 ms／Rust 4 ms、HTTP応答中央値は179.42／38.63 ms。Rustはデバッグビルド、旧TSはJitiであり、Stagingネットワークや本番構成の性能ではない。起動・ウォームアップ条件が異なる旧混在試験のQueue値は性能比較に使えない。根拠: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T030510Z-coordinator-queue-loopback-comparison.md、docs/migrations/rust/compatibility-matrix.md:99。
- 報告（未検証）: 【CI時間】旧PRの11分44秒と現行PRの19分15秒は実績として記録できるが、実行機、試験範囲、初期キャッシュが揃わず、同条件比較には採用できない。同一Macでの共通DBケース2件の中央値855.98／701.25 msは部分比較であり、呼出し層が異なり、依存取得・ビルド・CI全体を含まない。残る不足は同じ実行機・キャッシュ条件、対応する試験範囲、依存取得からDB準備までの計測境界を揃えたCI全体の比較。根拠: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T075645Z-coordinator-g1-pr-ci-timing.md、implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T032527Z-coordinator-matched-ci-database-cases.md。
- 報告（未検証）: 【本番切替準備】別の稼働中Production環境はないと確認され、現行受入対象はStaging VPSと署名済みRunnerと記録されている。配布・受付再開の実績は準備の根拠になるが、本番環境への切替完了の証拠ではない。計画本文を直接参照できないため、準備項目全体の完了判定は保留。根拠: docs/migrations/rust/compatibility-matrix.md:8、implementation-tasks/summaries/2026-12/08/20261208T023941Z-coordinator-g1-g2-current-evidence.md。

## Follow-up

- 計画本文のG1未チェック項目を正確に一対一で確定するには、対象計画ファイルを読取範囲に追加するか、該当箇所を提示してください。
- 署名済みRunnerと対象Control Planeの試験専用経路について、個別の既存契約試験でG1を受け入れるか、同一実行の証拠を独立した必須条件とするかを計画本文と照合して確定してください。
