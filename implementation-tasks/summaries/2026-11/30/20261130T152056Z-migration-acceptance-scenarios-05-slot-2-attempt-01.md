# migration-acceptance-scenarios-05 実行Summary

- Task: migration-acceptance-scenarios-05
- Worker: slot-2
- Attempt: efe5c986-5799-401b-9556-704aa21736ed
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:20:56.478Z

## 実行結果

AC-09、AC-12、AC-16の主要な移植差とPhase 1の延期範囲を確認した。通常動作への影響として、初期解析のAI影響提案と、配布RunnerによるExploreを含むWorkflow実行の差が大きい。ただし、全分岐・全試験の個別照合は完了していない。

## 変更Path

- なし

## 検証

- 指定コミットの git show・git grep、および指定された仕様・移植調査資料の読取: 実行した。リポジトリの変更、試験実行、実VPS・S3・VM・GitHubへの接続は行っていない。gitは一時キャッシュを作成できない警告を出したが、参照したソースは取得できた。

## Findings

- 報告（未検証）: AC-09: 旧Runner 84ab9b8の src/initial-analysis/runner.ts:795-804 はSupervisorが構成されている場合に静的解析Draftへ影響提案を追加し、同:807-820で送信する。配布Runner f25d5bcの crates/awop-runner/src/analysis/handler.rs:198-230 はSnapshotからDraftを作る経路に提案生成を接続しておらず、analysis/draft.rs:219-221 は提案付きDraftの配信用変換を拒否する。したがって、構成済みAIによる通常の初期影響提案は移植差として確認できる。TS/JS解析自体は旧 src/initial-analysis/generic-git-analyzer.ts:1-2 と新 analysis/supervisor.rs:63・analysis/legacy_typescript.rs:1 に入口があり、解析器全体が欠落したという意味ではない。
- 報告（未検証）: AC-09: 旧版は長時間解析中の進捗を定期送信し、送達不明時に同じ連番・内容を再試行する。配布版は段階変更時の通知が中心で再送がない。旧 Runner 84ab9b8 src/initial-analysis/runner.ts:536,614、新 f25d5bc analysis/handler.rs:174-195・runtime/initial_analysis_mailbox.rs:68,129。中断後の停止結果保存にも差があるが、通常通知先で停止を確認できない条件に限定される。旧 src/initial-analysis/runner.ts:869,925、新 analysis/transport.rs:111・analysis/handler.rs:246-247。移植調査資料 docs/migrations/rust/2026-11-30-parity/verification.md:38,41 は、共有Macでの中断実測はないと明記している。
- 報告（未検証）: AC-09: Task ID付き初期解析割当は、旧Control Plane 26d9455 src/control-server/runner/initial-analysis-production-transport.ts:162・initial-analysis-runner-transport.ts:615 で扱う一方、81a55d6 crates/awop-control-plane/src/runner_initial_analysis_claim.rs:168 では503となり、runner_initial_analysis_messages.rs:133 の結果検索もTask IDなしに限定される。プロジェクト単独の初回解析が同じ条件で失敗するという結論ではない。移植調査資料 docs/migrations/rust/2026-11-30-parity/findings.md:31。
- 報告（未検証）: AC-09の試験範囲: 旧Runnerの静的解析・Git結合試験は docs/migrations/rust/compatibility-matrix.md:24 に列挙される。新Control Plane 81a55d6 crates/awop-control-plane/tests/browser_auth_http.rs:2649-2684,5039-5134 はDraftをfixtureとして投入して表示・公開を確認するもので、通常初期解析から全Mapが生成される証明ではない。docs/dev/task-workflow-phase1-delivery-20261009.md:19 もPhase 1の初期Mapは開始前fixtureと区別している。
- 報告（未検証）: AC-12: requirements/12-acceptance-scenarios.md:327-331 と docs/dev/task-workflow-phase1-delivery-20261009.md:17-19 は、Map同期を次フェーズへ延期し、Implementation DONEでは未同期だけを理由に止めず baselineMapUpdated=false と既存Map Versionを保持すると定める。したがって、自動Map同期がPhase 1 DONEの必須条件でないこと自体を移植欠落とは扱えない。旧Control Plane 26d9455 src/control-server/task-assignment/task-state-lifecycle.ts:638-648 のDONE判定も baselineMapUpdated を必須にしていない。
- 報告（未検証）: AC-12: 旧Control Plane 26d9455 src/control-server/persistence/map-change-set-apply-repository.ts:1457-1496 はMap適用時、条件を更新し、他の条件を満たすREVIEW Taskを同一処理でDONEへ遷移させる。新81a55d6 crates/awop-control-plane/src/map_incremental_application_write.rs:115-144 はMapとImpactを更新してbaseline条件を記録するが、この処理でTaskをDONEに遷移させない。これは適用処理単位の差であり、Phase 1ではMap更新がDONE必須条件という意味ではない。配布版でこの適用関数を自動起動する経路は確認できていない。旧 tests/integration/awop-08-07-c1-baseline-apply.test.ts:127,208 と tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:417-452 は増分適用・解析を試験するが、これだけで通常の製品経路全体の自動同期を証明できない。
- 報告（未検証）: AC-16: 旧Runner 84ab9b8 src/runtime/main.ts:1142-1150 はTask受領要求を送る経路を持つ。配布Runner f25d5bc crates/awop-runner/src/runtime.rs:1103-1112,1348-1351 は通常受領・命令処理にTask Hostを要求し、同梱Hostの runtime/installed_vm_task.rs:178-183,357-359 はWorkflow付き命令を許可しない。Exploreの処理関数が存在しても、配布Runnerの通常経路からExploreの正常終了まで進めることは確認できない。移植資料 docs/migrations/rust/2026-11-30-parity/verification.md:32-41 は通常起動のコード調査であり、Stagingで受領から完了までの実測ではないと限定している。
- 報告（未検証）: AC-16: 旧Control Plane 26d9455 src/control-server/task-assignment/task-state-lifecycle.ts:514-545,619-635 は調査・事実・仮説・未確認事項・Evidence・範囲・依存関係・Supervisor受理と4種類の次処理をDONE条件として扱う。新81a55d6 crates/awop-control-plane/src/runner_workflow_explore_done.rs:12-17,29-90 も4分岐、現行Execution・範囲・Gate等を検査してEvidence保存と完了処理を行う。存在する分岐を、配布Runnerから実行可能である証拠とは区別する。
- 報告（未検証）: AC-16: 移植資料 docs/migrations/rust/2026-11-30-parity/verification.md:17,24-26 に記録されたローカルDB比較では、正規受領後のExplore結果送信は両版HTTP 204、結果1件・命令2件だが、元命令は旧版ACKNOWLEDGED・確認時刻あり、新版SENT・確認時刻なし。旧26d9455 src/control-server/persistence/command-result-repository.ts:332,382、新81a55d6 crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:507。旧Workflow 11試験はTSで成功し、HTTP置換では旧8件・Rust1件が元試験の最後まで到達したが、3件は内部例外の要求を含むため、この数の差をそのまま欠落機能数にはできない。
- 報告（未検証）: 読取範囲の限界: 指定された仕様・移植資料と固定コミット内の関連箇所を選択的に調査した。Protocolの固定版11c5bc6・529b060、Web、全旧試験の各assertion、AC-09のDemo一連動作、AC-12の承認・エスカレーション全経路、AC-16の4分岐すべてについて、本番入口からDB更新まで個別に照合していない。資料に記載された過去の実測を引用し、今回再実行したとは主張しない。

## Follow-up

- 未照合の各ACの旧・新の本番入口から永続化までと、対応する旧・新試験のassertionを固定版で個別に照合する。
