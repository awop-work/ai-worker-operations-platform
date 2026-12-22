# AWOP-17-R2-W11-structure 実行Summary

- Task: AWOP-17-R2-W11-structure
- Worker: slot-1
- Attempt: 717e64f3-2144-4c00-9555-3e04660395ea
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-22T02:49:26.558Z

## 実行結果

R2-W11の9件を横断して静的レビューを実施した。実装上の問題を4件、検証上の不足を2件確認した。特に、新規ファイルを含む統合のマップ反映と内部Version 0の契約に修正が必要。AWOP-17-16-C4は正式な実行順でもIN_PROGRESSで、通常起動したRunnerと専用DBを接続した一連の検証を確認できないため、Waveの受入判断は保留とする。ファイル変更、試験実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- 対象リポジトリのAGENTS.md、指定9件の正式Ticket、implementation-tasks/EXECUTION_ORDER.md:575-587、.agents/skills/awop-ticket-delivery/references/wave-review.md、detailed-design/architecture/system-architecture.md:24-45を照合: 8件がDONE、AWOP-17-16-C4がIN_PROGRESS。Wave末尾の構造レビューは全Ticketが受入可能になった時点を前提としている。現行変更のレビューは実施できたが、最終受入の前提は未成立。
- 指定パスに限定したgit rev-parse、git diff HEAD、git ls-files --others --exclude-standard、Protocol・Opsのgit diff HEAD^ HEADによる差分確認: Control Plane 7f8b4d0b935c、Runner fb40ca931d22、Web 5a89c864f39fを基準とする作業ツリーと未追跡対象、Protocol a45270b7bdcc、Ops 7b0c92c1c3ffの変更を確認。Cargo.toml、Cargo.lock、Webのpackage.jsonとlockfileの参照先を照合した。指定範囲では新たなRuntime間の直接依存、循環依存、不要な機能切替は見つからなかった。
- awop-runner/crates/awop-runner/src/runtime/task_cli.rs:550-611、transport/cli_task_read.rs:488-528、awop-control-plane/crates/awop-control-plane/src/browser_finalizer_start.rs:189-247,304-445、runner_finalizer_automatic.rs:152-207,260-309、runner_finalizer_queue.rs:283-380と関連試験を照合: 手動開始で受領した対話と現在の権限を確認し、サーバーで受領者、選択版、検証状態と操作IDを照合する経路を確認。自動操作との前提共有、3設定の組合せ、失効、別利用者、提出先変更とPR作成の競合を扱う試験がある。
- awop-control-plane/crates/awop-control-plane/src/cancel_repository.rs:39-86、cancel_repository_test.rs:56-124,160-198、runner_finalizer_automatic_test/submission.rs:534-538,876-912、browser_dashboard_recovery.rs:19-25をrequirements/07-conflict-and-gates.md:358と照合: 通常中止と確認記録・変更予約を同じ取引で処理する経路を確認。PUSH未確認の試験はある。統合結果UNKNOWNの受理から通常中止までを接続する試験と、対象外のcancel_persistence::persistによる補完の有無は確認できなかった。
- awop-runner/crates/awop-runner/src/runtime/installed_finalizer/integration.rs:239-253,278-337、maps.rs:128-231、transport/production.rs:794-874、awop-control-plane/crates/awop-control-plane/src/runner_submission.rs:90-98、runner_incremental_map.rs:56-145,284-397,400-597、map_incremental_application.rs:165-218を照合: 統合成功の応答消失後は保存済みの結果と現在の選択を再照合する。完了通知後の増分反映は別取引で、版競合時は再照会して再評価する。本人、現在のセッション、受領、実行、検証、基準ブランチを照合する一方、新規ファイルを含む書き込みの投影が成立しない。
- awop-protocol/schemas/runner/finalizer.schema.json:1132-1138、bindings/typescript/src/generated/validators.ts:103048、runner-api/incremental-map.ts:31-41、crates/awop-protocol/src/rules/runner/incremental_map.rs:47-110,129-136をrequirements/08-maps.md:107-125,175-181と照合: 増分契約はbeforeがnullの新規ノードを許容している。一方、マップ版番号には最小値1のSchemaVersionを使用し、内部Version 0を表現できない。Control Planeは保存された版番号をそのまま応答に含めて契約検証する。
- awop-runner/crates/awop-runner/src/runtime/installed_finalizer/ownership.rs:1834-1897,2081-2207,2360-2376、awop-control-plane/crates/awop-control-plane/src/runner_finalizer_automatic_test/submission.rs:1810-1815,1877-1891、tests/map_incremental_http.rs:144-149,173-179,228-237,267-311をAWOP-17-16-C4.md:43-49と照合: Runner側はローカルGitと応答消失、版競合後の再送を扱うが、マップ応答を試験側で組み立てる。サーバー側は専用DB用の準備とHTTP試験で権限失効、保存失敗、競合、履歴、完了維持を扱う。両者を通常起動の接続で通した証拠は指定範囲にない。
- awop-control-plane/crates/awop-control-plane/src/browser_dashboard_execution.rs:83-101、browser_dashboard_recovery.rs:46-108,131-212、awop-web/src/app/project-dashboard/project-dashboard-logic.ts:1310-1327、project-dashboard.tsx:2188-2212、tests/project-dashboard/render.integration.test.tsx:748-765とRunner設定の復旧表示試験を照合: 実行履歴と現在の実行を区別し、中止表示を2択に限定する構成を確認。接続済みで安全確認待ちのRunnerについて、Control Planeの実際のreconnecting値とWeb試験の入力が一致していない。
- awop-control-plane/prisma/migrations/20261222040000_platform_improvements/migration.sql:3-15,59-84、crates/awop-control-plane/src/feedback_reports/collection.rs:23-57、platform_improvements.rs:48-138、tests/platform_improvements.rs:250-276,372-444をrequirements/16-awop-feedback.md:85-97と照合: 提案、紐付け、Issue作成予約の同時保存、再処理時の手動移動先の保持、管理者確認、版競合と監査を確認。自動集約は3項目の文字正規化後の完全一致に限定されている。
- awop-control-plane/crates/awop-control-plane/src/backup_projects.rs:235-265,279-405、restore.rs:68-115、tests/restore_ledger.rs:306-345,427-478をAWOP-17-20-C5と照合: 最新台帳の再確認、除外処理、復元世代の更新と失効、Artifactの切替を確認。台帳欠落、処理中のデータ、保持対象、旧Browserセッションを扱う試験がある。指定試験単独では旧Runner結果の拒否まで確認できない。
- awop-protocol/crates/awop-protocol/src/rules/runner/task_repair.rs:57-173,205-231、rules/browser/task_repair.rs:58-105、rules/runner/workflow.rs:243-319、task_submission_diff.rs:102-147、対応するTypeScript規則、conformance/v1/task-repair.json、task-validation.json、crates/awop-protocol/tests/conformance.rs:1355-1468,1971-2077を照合: AWOP-17-10-C14の条件別評価、未解決事項と次の確認事項、およびAWOP-17-14-C33の実行済み検査と合格再利用の区別、対象範囲と版の検査を確認。指定された契約間で追加の不一致は見つからなかった。
- implementation-tasks/17-phase-2/evidence/AWOP-17-21-C4.mdとrequirements/10-deployment-and-quality.md:163-167、awop-ops/deployment/production/Caddyfile:65,94とtools/awop-ops/tests/admin_hosts.rs:272-280,314-357を照合: 集中条件Bの開始中央値は34.279msから111.024ms、安全停止は360.623msから800.251ms。測定値と未確定の本番負荷・容量条件を区別している。Opsは通常ホストのRunner向けPOST 2経路と管理ホストのGET 3経路を限定し、メソッド、余分なパス、ID長、誤ったホストを扱う試験がある。

### 受け入れ条件ごとの報告（最終判断前）

- 条件 1  met  検証 [1,2,3,4,5,6,8,9,10,11,12]  9件の指定範囲について責務、依存、共有状態、認可、信頼境界、副作用を照合し、実装上の問題を特定した。
- 条件 2  met  検証 [3,4,5,6,7,8,9,10,11,12]  指定された利用経路と関連試験、評価契約2件、性能資料、公開経路を静的に照合した。実接続と統合未確認後の通常中止については検証不足を区別して記載した。
- 条件 3  met  検証 [1,2,4,5,6,7,8,9,10,11,12]  実装4件と検証2件を分け、対象行、発生条件、影響、判断根拠、修正範囲を示した。確認できた範囲と未確認事項を明示し、Waveの受入完了は判定していない。

## Findings

- 報告（未検証）: [P1・実装] 確認済みの新規ファイルを増分反映できるようにする — awop-control-plane/crates/awop-control-plane/src/runner_incremental_map.rs:291-296,362-395、map_incremental_application.rs:170-180。WRITEごとに既存のACTIVEなFILEを要求し、ADDEDはRENAMEの対としてしか消費しない。対応が確定したPROPOSEDノードを追加する場合も照会全体が拒否され、同じ統合に含まれる既存ファイルの変更も反映できない。公開側もbeforeがnullの追加をRENAMEとして扱う。requirements/08-maps.md:107,175-181とProtocolのrules/runner/incremental_map.rs:74-89に従い、証跡が一致する追加を独立して扱い、ノードIDを維持する。追加単独と既存変更との混在、対応不明時の現行版維持を検証する。
- 報告（未検証）: [P2・実装] 増分マップ契約で内部Version 0を許容する — awop-protocol/schemas/runner/finalizer.schema.json:1132-1138、runner-api/incremental-map.ts:31、awop-control-plane/crates/awop-control-plane/src/runner_incremental_map.rs:444-454,565-570。内部版番号をそのまま使う応答に最小値1のSchemaVersionを適用している。空のBaselineを起点とする初回照会や0から1への履歴が契約検証を通らない。requirements/08-maps.md:123-125に合わせ、マップ版番号に非負整数の規則を使い、Rust・TypeScript両方で初回版と履歴を検証する。
- 報告（未検証）: [P2・実装] 接続済みのRunnerに再接続を要求しない — awop-web/src/app/project-dashboard/project-dashboard-logic.ts:1319-1325。awop-control-plane/crates/awop-control-plane/src/browser_dashboard_execution.rs:91-100はAVAILABLE等でもRUNNER_RECONNECT待ちならreconnectingをtrueにする。Webはこれを通信断と判定するため、安全確認待ちの利用者に再接続を促す。tests/project-dashboard/render.integration.test.tsx:760-764はfalseとnullを設定しており、この経路を捉えない。接続状態と安全確認待ちを分け、実際の応答で再開不可と確認手順を検証する。根拠はAWOP-17-23-C3.md:28,36-37。
- 報告（未検証）: [P2・実装] 同一内容の軽微な表記差で提案とIssue作成予約が分裂する条件を解消する — awop-control-plane/prisma/migrations/20261222040000_platform_improvements/migration.sql:3-8,70-80。手順名と改善案が同一でも、症状が「検証結果が次の計画に渡らない」と同文末に句点を付けたものでは別キーになる。各報告で新しい提案と予約を作るため、requirements/16-awop-feedback.md:85-91,97とAWOP-17-19-C5.md:30の集約条件を満たさない。原文と手動移動先を保持し、少なくとも意味の変わらない文末表記差を吸収する。2件の報告、1件の提案、1件の予約になることを検証する。
- 報告（未検証）: [P2・検証] 通常起動したRunnerから増分公開と履歴表示までを接続して確認する — awop-runner/crates/awop-runner/src/runtime/installed_finalizer/ownership.rs:1834-1897,2375-2376、awop-control-plane/crates/awop-control-plane/src/runner_finalizer_automatic_test/submission.rs:1810-1815,1877-1891、tests/map_incremental_http.rs:144-149,267-311。Runner側のloopbackでもマップ応答は試験内で生成し、サーバー側は別途組み立てた統合結果と更新案を使う。AWOP-17-16-C4.md:48が要求する実接続での受領、ローカルGit統合、周辺再解析、並行確定後の再照会、公開、履歴表示の一連の証拠が不足している。試験失敗を示すものではない。
- 報告（未検証）: [P2・検証] 統合結果が未確認のまま通常中止した場合の確認記録と予約を検証する — awop-control-plane/crates/awop-control-plane/src/cancel_repository.rs:39-42,56-80、cancel_repository_test.rs:56-124,160-198。追加処理は解放されたClaimが1件で、FinalizerコマンドがCLAIMEDまたは直下のreasonCodeがREMOTE_STATE_UNKNOWNの場合を調べる。runner_finalizer_automatic_test/submission.rs:876-912では統合結果のoutcomeにUNKNOWNを記録する経路がある。これに続く通常中止で、requirements/07-conflict-and-gates.md:358とAWOP-17-14-C7.md:40,46が要求するCancel Reviewと変更予約が残るかは未確認。対象外の永続化処理による補完もあり得るため、実装違反とは断定しない。

## Follow-up

- CoordinatorにAWOP-17-16-C4の同一候補版での実接続検証結果と受入状態の確認を依頼する。証拠がない場合は、正式Ticketの検証条件に沿って確認した後にWave末尾の判断を更新する。
- Coordinatorに統合結果UNKNOWNから通常中止までの既存検証結果、または該当する永続化処理の確認を依頼する。確認記録と予約の保持が既に保証されていれば実装修正は不要。
