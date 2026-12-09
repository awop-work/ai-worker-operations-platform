# review-g2-cp-legacy-gates-closure-v16 実行Summary

- Task: review-g2-cp-legacy-gates-closure-v16
- Worker: slot-1
- Attempt: 1d0166c1-8bb6-48dd-a2de-64ffb68ab11a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T11:42:25.697Z

## 実行結果

21ファイルの対応表を作成した。v16候補には多数の実DB成功記録があるが、Cancel受付とTask状態遷移などの必須挙動には対応を確定できない部分があり、旧ジョブ全体の撤去可能性はまだ判定できない。固定版CI成功、候補のローカル成功、試験定義のみの証拠は区別した。

## 変更Path

- なし

## 検証

- 指定されたCI定義、v16パッチ、Rustテスト、要件・Summaryを読み取り専用で照合: テスト、DB接続、外部接続、ファイル変更は行っていない。v16パッチは参照可能。

## Findings

- 報告（未検証）: 証拠の区分: B＝固定版の既存Rust CI成功記録、L＝候補の個別ローカル実DB成功記録、D＝試験定義または静的照合のみ、U＝必要な対応を未確認。PR #182のRust契約と旧Critical DBジョブの成功は固定版の証拠であり、v16候補CIの成功ではない。PR #183のマージツリーce546746に対するv16のパッチ適用検査成功は記録されているが、v16全体の必須CI成功は確認できない。根拠: spec/implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T075645Z-coordinator-g1-pr-ci-timing.md、spec/docs/migrations/rust/feature-inventory.md:137。
- 報告（未検証）: 1. runner-availability.test.ts — L: PAUSEと受領の両順序、HeartbeatとRECONCILE競合、権限失効、再接続後の停止維持と削除競合。Heartbeatの30秒ちょうどはD: SQL条件の静的照合で、時刻固定HTTP実行は未確認。根拠: spec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R35/20261208T104530Z-coordinator-rust-availability-authority-ci.md。
- 報告（未検証）: 2. awop-07-12-r6-runner-authentication.test.ts — L: Credentialのdigest保存、Pairing再送拒否、再接続時の認証。復元後の同一Runner再認証も候補で個別に実行。根拠: spec/implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-R6/20261208T102808Z-coordinator-rust-runner-authentication-ci.md、spec/docs/migrations/rust/feature-inventory.md:163。
- 報告（未検証）: 3. runner-repository-setup.test.ts — L: 書込み失敗のrollback、同時登録、Runner削除・Membership退出・Credential失効との競合、無効対象の拒否。根拠: spec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R30/20261208T102004Z-coordinator-rust-repository-setup-ci.md。
- 報告（未検証）: 4. runner-registration-removal.test.ts — L: Browser認証、Project横断失効、rollback、接続競合と、解除待機中に先行発行されたCredentialの失効。根拠: spec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R26/20261208T091950Z-coordinator-rust-browser-runner-removal.md、同ディレクトリの20261208T104530Z-coordinator-rust-browser-removal-issuance-order.md。
- 報告（未検証）: 5. runner-self-revocation.test.ts — B/L: 既存Rust試験の途中失敗・接続・Credential更新競合に加え、候補で履歴と他Runnerの維持、live edgeが残る再送の無変更拒否を確認。根拠: spec/implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R42/20261208T102808Z-coordinator-rust-self-revocation-ci.md。
- 報告（未検証）: 6. awop-02-09-repository-ownership/repository-ownership.test.ts — L: Canonical Identityの競合、情報非開示、解除後の移動履歴、旧Identityの実Migration、同一Projectへの再登録と復元前Session拒否。根拠: spec/implementation-tasks/summaries/tickets/02-project-access/AWOP-02-09-R1/20261208T092302Z-coordinator-rust-repository-ownership-ci.md、AWOP-02-09/20261208T093544Z-coordinator-rust-repository-reregistration.md。
- 報告（未検証）: 7. awop-09-14-C0/task-comment-repository.test.ts — L: コメントの原子性とrollback。既存Rust試験には順序とProject分離も定義されている。根拠: spec/docs/migrations/rust/feature-inventory.md:165、spec/implementation-tasks/summaries/2026-12/08/20261208T081652Z-review-g2-critical-ci-project-membership-4bf524c-slot-2-attempt-01.md。
- 報告（未検証）: 8. awop-09-14-C1/task-comment-api.test.ts — L: CSRF拒否時に既存コメントとTask行を維持。D: 認証、Project分離、入力と退会後の拒否を既存HTTP試験で確認。根拠: spec/implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-14-C1/20261208T110403Z-coordinator-rust-comment-csrf-ci.md。
- 報告（未検証）: 9. awop-09-21-c14/conversation-delivery.test.ts — L: Webのoffline・再接続・旧世代拒否・結果重複、CLIの送信・読取・別利用者拒否、承認から初回Plan保存までの再送と満杯時の原子性。U: 旧Web開始replayの古い操作や別Project読取について、現行要件に必要な保証との完全な対応は確定していない。根拠: spec/implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261208T111511Z-coordinator-rust-conversation-reconnect-ci.md、同ディレクトリの20261208T112833Z-coordinator-rust-cli-conversation-restore-ci.mdと20261208T113813Z-coordinator-rust-approval-initial-plan.md。
- 報告（未検証）: 10. awop-02-10-project-creation-production.test.ts — L: Project作成の専用DB試験。D: Project、設定、Role、Membership、MapRoot、Auditの保存をRust HTTP試験が検査。旧ケースの全条件との対応は未確定。根拠: spec/implementation-tasks/summaries/tickets/02-project-access/AWOP-02-02-D2/20261208T090527Z-coordinator-rust-project-creation-test.md、spec/implementation-tasks/summaries/2026-12/08/20261208T081652Z-review-g2-critical-ci-project-membership-4bf524c-slot-2-attempt-01.md。
- 報告（未検証）: 11. awop-04-01-R1-task-lifecycle-mutation.test.ts — B/L: 明示RESUMEによる新Executionと、候補のbaselineMapUpdated=falseのDONE・既存Map保持には対応証拠がある。U: 受領から構造化WAITING、再開時のwaitingInfo解除、stale versionやmetadata欠落時のTask・履歴不変を一続きに示す実DB証拠、および未達DONEの両Task種別の対応は未確定。根拠: spec/implementation-tasks/summaries/2026-12/08/20261208T094023Z-review-g2-lifecycle-state-coverage-f9c1ecf-slot-1-attempt-01.md、spec/implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-02-C1/20261208T100343Z-coordinator-rust-integration-result-ack.md。
- 報告（未検証）: 12. awop-06-09-project-fair-admission/admission-transaction.test.ts — D: Rust側にAdmissionと専用receipt admission DBのCI選択がある。U: Project間の公平性、競合時の枠・永続化の原子性について、この旧ファイルの各条件と成功記録の対応は確定できなかった。根拠: control-plane/.github/workflows/ci.yml、control-plane/crates/awop-control-plane/tests/browser_auth_http.rs。
- 報告（未検証）: 13. awop-06-09-r4-safety-product-paths.test.ts — B/L: Lease更新後の旧expiry・旧停止結果の無効化、停止証明の拒否、通常ResultのACK、Git監査、Cancel配送、offline時の排出制限を候補で実DB確認。U: 旧Heartbeatのoperation identityがSession versionをまたいで維持される条件の実行証拠は確定できない。根拠: spec/docs/migrations/rust/feature-inventory.md:169、spec/implementation-tasks/summaries/2026-12/08/20261208T092604Z-review-g2-task-lifecycle-safety-f9c1ecf-slot-2-attempt-01.md。
- 報告（未検証）: 14. awop-06-06-waiting-lease-release.test.ts — B/L: 既存の停止証明後のLease解放に加え、別ProjectのWAITING担当者による受領制限を候補で実DB確認。根拠: spec/implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-06/20261208T083307Z-coordinator-rust-waiting-receipt-guard.md。
- 報告（未検証）: 15. awop-07-07-c2-gate-auth-race.test.ts — L: Human Gate判断とMembership退出の競合で、古い権限による判断を保存しない。根拠: spec/implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-07-C2/20261208T110403Z-coordinator-rust-gate-authority-ci.md。
- 報告（未検証）: 16. awop-07-11-c0-cancel-state-machine.test.ts — B/L: 既存CANCELING以降のSTOP配送、結果ACK、terminal・cleanupには対応試験がある。U: Cancel受付でのCANCELING遷移とExecution無効化のRust永続化入口は確認できない。旧Repository直呼びの挙動と公開経路からの到達可能性は区別する。根拠: spec/implementation-tasks/summaries/2026-12/08/20261208T100806Z-review-g2-cancel-ingress-reachability-f9c1ecf-slot-1-attempt-01.md、spec/requirements/07-conflict-and-gates.md:323。
- 報告（未検証）: 17. awop-07-11-c2-cancel-auth-offline-races.test.ts — L: 旧SessionのCancelを新Sessionへ誤配送せず、後続Cancelを処理する候補実DB試験。U: Cancel受付時の操作者権限と失効競合は、上記受付入口が未確認のため同等と断定できない。根拠: spec/implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-09-R4/20261208T101456Z-coordinator-rust-safety-offline-cancel-drain.md、spec/requirements/07-conflict-and-gates.md:352。
- 報告（未検証）: 18. awop-invite-production-composition.test.ts — L: Rust HTTPとメールアダプターで権限拒否、配信、期限切れ・失効、配信失敗後の再発行、応答・監査の秘密値非露出を確認。根拠: spec/implementation-tasks/summaries/tickets/02-project-access/AWOP-02-05-D3/20261208T093544Z-coordinator-rust-invite-delivery-ci.md。
- 報告（未検証）: 19. awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts — B/L: 既存の並行受諾・Code消費に加え、候補で発行者の権限失効とAudit失敗時の原子性を確認。根拠: spec/implementation-tasks/summaries/tickets/02-project-access/AWOP-02-05-D2/20261208T083307Z-coordinator-rust-invite-acceptance-guards.md。
- 報告（未検証）: 20. awop-10-04-c0-restore-generation-invalidation.test.ts — B/L: 復元成功時のSession・Credential・Execution等の失効とrollbackに先行証拠があり、v16で旧Task Result再送拒否と関連行不変を個別に確認。U: 世代更新中のDB制約違反時のrollbackとfenceの可視性が現行境界で必要か、直接対応する証拠は未確定。根拠: spec/implementation-tasks/summaries/2026-12/08/20261208T110820Z-review-g2-legacy-restore-generation-gate-f9c1ecf-slot-1-attempt-01.md、spec/implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-04-C0/20261208T113813Z-coordinator-rust-restore-old-task-result.md。
- 報告（未検証）: 21. awop-11-02-c1-demo-fixture-regression.test.ts — B: PR #182のRust契約ジョブには固定Runnerを用いたsynthetic初期解析が含まれる。D: 現行CIは同試験を条件付きで選択。U: 旧DEMO fixtureの各永続化・認可条件との対応をこの調査では確定できない。根拠: control-plane/.github/workflows/ci.yml、spec/implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-08-C0/20261208T075645Z-coordinator-g1-pr-ci-timing.md。
- 報告（未検証）: 旧Critical database gatesジョブには、上記21ファイルの後に結果継続の別ステップもある。固定版PR #182・#183の成功と既存撤去候補の記録を21行と別に扱う必要がある。根拠: control-plane/.github/workflows/ci.yml、spec/docs/migrations/rust/feature-inventory.md:159。

## Follow-up

- 旧ジョブ全体の撤去判断前に、既存証拠を使ってTask WAITING／RESUME、Project公平受付、Cancel受付と権限、DEMO fixtureの未確定条件を現行要件およびRustの実行記録へ対応付ける。対応が確認できない条件だけを残す。
- v16候補の必須CI結果を、固定版PR #182／#183の成功と区別して確認する。既に成功が記録された個別テストの再実行や追加のライブ環境は提案しない。
