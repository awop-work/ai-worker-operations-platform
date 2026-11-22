# test-case-audit2-cp-dashboard-and-approval-review-2-small-1 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-2-small-1
- Worker: slot-1
- Attempt: 15702002-4e9c-49f5-8a70-c937eadecbd9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:31:01.648Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6fを確認し、22宣言のうち20件を「残す」と判定した。cleanupの入力形状に関する2件は、現在の保存経路または既存永続データでその形状が発生する根拠を確認できず未判定とした。リポジトリ変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象の固定コミットと一致。
- CASE|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|309|残す|既にREVIEWのTaskを確認する場合、WAITING向け読取を拒否しつつ事実だけ保存し、偽の状態遷移履歴を作らない。壊れると画面状態や履歴が実態と食い違う。|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:314、:317、:323、:338、:339；src/auth/server-bootstrap.ts:2038: 静的照合
- CASE|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|346|残す|WAITINGで統合確認しても他のDONE条件が未充足なら、事実を保存してREVIEWに戻す。誤ってDONEにすると未完了Taskが完了扱いになる。|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:351、:354、:365、:372；requirements/13-decisions.md:184: 静的照合
- CASE|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|382|残す|全DONE条件が揃った統合確認で、実DBにDONEと両段階の履歴を保存する。壊れると完了できないか状態と履歴が不整合になる。|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:387、:398、:403、:409；requirements/13-decisions.md:184: 静的照合
- CASE|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|423|残す|他の条件が揃ってMapのみ未同期の場合もDONEに進み、未同期の事実を保持する。壊れると現行Phase 1でTaskが不当に完了不能になる。|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:428、:440、:441；requirements/13-decisions.md:184: 静的照合
- CASE|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|452|残す|監査追加後の失敗時、統合事実・状態・履歴を同じDBトランザクションで取り消す。壊れると監査のない完了や部分保存が生じる。|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:475、:478、:483、:488；src/control-server/task-assignment/implementation-done-fact-repository.ts: 静的照合
- CASE|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|501|残す|同じ期待Versionから二つのPrisma Portが確認を競合させる。両方が成功すると状態遷移や監査が二重に保存され得る。|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:501、:508、:518；src/control-server/task-assignment/implementation-done-fact-repository.ts: 静的照合
- CASE|tests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts|305|残す|実DBのMap Change Approvalを対象Project・TaskのDashboard読取とserializeに通す。壊れると承認への導線や担当者の操作が欠落し、読取でGateを変更するおそれがある。|tests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:318、:323、:328、:335、:342；src/auth/server-bootstrap.ts:1672；requirements/09-interface-and-artifacts.md:59、:75: 静的照合
- CASE|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts|818|残す|永続化されたExecution、Snapshot、Binding等からBrowser用Finalizer状態を組み立てる。壊れるとTask画面が実際の完了段階や操作可否を誤表示する。|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:823、:824、:837、:848；src/auth/server-bootstrap.ts:1533；requirements/09-interface-and-artifacts.md:77: 静的照合
- CASE|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts|861|残す|担当外ユーザーまたは古いSnapshotで手動Finalizerを開始する場合、Git呼出前に拒否する。壊れると権限外または未検証の変更が外部へ送られ得る。|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:870、:877、:881、:900、:902；requirements/04-workflow.md:176、:178: 静的照合
- CASE|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts|910|残す|途中完了から最初の未完了段階を再開し、後段単独指定と不正Checkpointを拒否する。壊れると操作順序の迂回や不正な再開が起きる。|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:919、:922、:929、:952、:958；requirements/04-workflow.md:178、:180: 静的照合
- CASE|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts|968|残す|失敗または不整合のDraft PR記録がある場合、TaskとDashboardの両読取でリンクを出さない。壊れると存在しない成果物へ利用者を誘導する。|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:968、:1041、:1049、:1055、:1059；requirements/09-interface-and-artifacts.md:75: 静的照合
- CASE|tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts|277|残す|実DBでBindingを許可し初期解析を再送後、失効・古い要求・Project越境を拒否する。壊れると失効済みBindingを使った処理や重複委譲が起き得る。|tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:329、:399、:408、:413、:420；src/control-server/analysis/automatic-initial-analysis.ts:98；src/control-server/authorization/project-scope-runner.ts:557: 静的照合
- CASE|tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts|466|残す|初期解析の再送とBinding交換時に、対象の正確なBindingを保存する。壊れると別Bindingの解析結果や委譲を既存処理と混同する。|tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:537、:610、:615、:630、:651；src/control-server/analysis/automatic-initial-analysis.ts:98: 静的照合
- CASE|tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts|658|残す|Restore Generation更新後に旧Runner principalで認可する。壊れると復元前に失効すべき主体がProjectへアクセスできる。|tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:695、:707、:716、:728；src/control-server/authorization/project-scope-runner.ts:557: 静的照合
- CASE|tests/integration/awop-09-19-c33-d3/migration.test.ts|224|残す|旧形式の解析行を含むDBにmigration 53を適用する。壊れると既存データが失われるか、実在しないBindingとの関連が捏造される。|tests/integration/awop-09-19-c33-d3/migration.test.ts:224、:231、:241、:251、:258；tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:466: 静的照合
- CASE|tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts|411|残す|実compositionのHuman Gateを未割当に戻した後、一覧表示と旧承認者の判断拒否を確認する。壊れると未割当Gateが見えなくなるか旧承認者が判断できる。|tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:421、:434、:456、:460、:477、:490；requirements/07-conflict-and-gates.md:301: 静的照合
- CASE|tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts|458|未判定|cleanupObservation.cleanupの二重構造を読めない場合、失敗状態や段階が表示されない可能性がある。ただし現在の保存入口または既存永続データがこの形を生成する証拠が不足する。|tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:458、:463、:481；src/control-server/workflow/dashboard-cancel-cleanup-read.ts:250；src/control-server/task-assignment/cancel-offline-race-recovery.ts:485；tests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:437: 静的照合。保存される入力形状と移行対象の確認が必要。
- CASE|tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts|486|未判定|cleanupAttemptとcleanupFailureStageを含む観測を読めない場合、再試行回数や失敗段階が欠ける可能性がある。recovery decisionに同名の出力はあるが、それがこの形で保存されDashboardへ届く証拠が不足する。|tests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:486、:491、:507；src/control-server/task-assignment/cancel-offline-race-recovery.ts:915；src/control-server/workflow/dashboard-cancel-cleanup-read.ts:143、:150: 静的照合。recovery decisionから永続観測への接続または既存データの確認が必要。
- CASE|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts|97|残す|サーバー所有のGroup表示を発行済みsourceに変換し、引き渡されたtransactionでbindingする。壊れると表示の出所や保存対象が不整合になり、不要な内部情報が返るおそれがある。|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts:101、:120、:130；src/control-server/request/request-production-composition.ts:507；requirements/09-interface-and-artifacts.md:54: 静的照合
- CASE|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts|140|残す|欠落・Project越境・ID不一致・危険な表示名・stale source等をbinding前後で拒否する。壊れると誤った共有表示や安全でない値が保存・返却され得る。|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts:149、:153、:160、:168、:176、:200；src/control-server/task-assignment/task-group-dashboard-display-producer.ts:469: 静的照合
- CASE|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts|212|残す|Supervisor提案を既存GroupのサーバーSnapshotで検証する際、発行済み表示sourceを返し、必要なsourceの欠落を拒否する。壊れるとGroup表示を安全に引き継げない。同期・非同期入口は共通の提案検証へ接続する。|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts:222、:258、:272、:305；src/control-server/request/supervisor/supervisor-proposal-validation.ts:393、:408、:439；src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:280: 静的照合
- CASE|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts|347|残す|既存Groupへ子Taskを作成する際、Group関連付けと表示bindingへ同じtransactionを渡す。壊れるとTaskとGroup表示の関連が食い違う。97行の単体producer検証はTask作成経路を通らない。|tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts:502、:513、:529、:530、:546；tests/unit/awop-09-03-c0-i4-task-group-display-producer.test.ts:97；requirements/09-interface-and-artifacts.md:54、:75: 静的照合

## Findings

- 報告（未検証）: 残すと判定したケースは、指定テストの観測と実装入口または要件を照合した結果であり、全リポジトリの重複不存在を証明したものではない。
- 報告（未検証）: 実DB検証は実行していない。DB統合テストの成功やskipの解消は確認していない。

## Follow-up

- 未判定の2件について、cleanup観測の現在の保存形式と、過去に保存された形式を確認する。該当形式がサポート対象なら製品入口から到達できる代替テストも照合し、対象外なら削除可否を再判定する。
