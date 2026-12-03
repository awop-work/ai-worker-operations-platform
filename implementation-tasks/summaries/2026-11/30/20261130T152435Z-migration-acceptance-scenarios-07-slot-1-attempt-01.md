# migration-acceptance-scenarios-07 実行Summary

- Task: migration-acceptance-scenarios-07
- Worker: slot-1
- Attempt: 809be86a-ad14-4389-ab35-58c24073aaf6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:24:35.853Z

## 実行結果

AC-11、AC-18、AC-22について、固定版のコードから主な挙動と試験の接続範囲を確認した。通常動作に影響するRunnerのWorkflow・判断待ち通知・Checkpointの差と、旧試験だけで確認されたCancel Review・再提出処理を区別した。ただし、指定された全読取範囲の網羅的照合と各ACの全受入条件の検証は完了していない。

## 変更Path

- なし

## 検証

- git rev-parse --verify <指定された各旧・新版commit>: Control Plane、Runner、Protocolの6 commitをローカルで確認した。
- 固定commitに対するgit show / git grep、および指定仕様文書の読取: 静的調査のみ。テスト、実VPS、実S3、VM、GitHub操作は実行していない。
- git status --short -- requirements/12-acceptance-scenarios.md docs/migrations/rust docs/dev/task-workflow-phase1-delivery-20261009.md: 仕様RepositoryのHEADは5745daea6056a689a71450e2ec438f8c9a3c7500。migration資料の一部は既存変更または未追跡であり、固定commitの証拠として扱っていない。

## Findings

- 報告（未検証）: 【AC-11・通常動作】旧Runner 84ab9b8のsrc/runtime/remote-cancel-production-host.ts:1263はWorkflow実行ホストを通常構成に接続し、同:1715は判断待ちイベントの再送ループを起動する。src/runtime/cli-task-coordinator-state.ts:462,751にはWAITINGイベントと再送処理がある。配布Runner f25d5bcのcrates/awop-runner/src/runtime/installed_vm_task.rs:178はWorkflow付きpayloadを除外し、同:357はworkflow_allowedをfalseとする。同:301は通常CHECKPOINTを含む対象外入力のscopeを解決しない。workflow/coordinator.rs:51には停止後の待機・送信抽象処理があるが、同:166以降で確認できた呼出しはFixtureによる試験であり、配布サービスのWorkerイベントから通知・再送までの接続は確認できていない。したがってGate判断そのものの保存と、通常Runnerから判断待ちに到達できることは別の問題である。旧実機で全Workflow段階が完走したとは確認していない。
- 報告（未検証）: 【AC-11・Gate判断】旧Control Plane 26d9455のsrc/control-server/gate/human-gate-domain.ts:229,285は同じGateの承認者と履歴を更新する。Rust 81a55d6のcrates/awop-control-plane/src/human_gate_decision.rs:113,146,202,218,227,255は権限・対象を確認し、OPENを維持して履歴とcurrentApproverIdを更新する。これは判断処理のコード比較であり、ACにある追加技術範囲検出からWorktree・Checkpoint保持、実行枠解放までの一連の成立を証明しない。
- 報告（未検証）: 【AC-18・旧試験と配布Rust】旧Control Plane 26d9455のsrc/control-server/task-assignment/cancel-review-state-machine.ts:16は二択を定義し、src/control-server/persistence/cancel-review-repository.ts:483,607,625,656はReview作成・判断と未統合時のClose/Delete handoff作成を実装する。tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:316,346,404はRepositoryを直接組み立てて検証する。旧製品入口から新規Review作成までの通常接続は確認できていないため、これを旧通常動作の移植漏れと断定できない。Rust 81a55d6のcrates/awop-control-plane/src/runner_remote_cancel_claim.rs:63は既存handoffを選択し、tests/browser_auth_http.rs:5611は対象レコードを直接投入する。Review生成・二択判断からhandoff新規作成までの同等経路は調査した範囲では確認できなかった。
- 報告（未検証）: 【AC-18・試験範囲】作業ツリーのdocs/migrations/rust/compatibility-matrix.md:93-94には、合成したRemote操作結果を使ったClose/Delete結果の再送とCANCELED確認が記録されている。これは生成済みhandoffの受領・結果処理の証拠であり、Reviewの発生、利用者の二択、実Git操作、Revert統合までを実証するものではない。同資料は未コミット変更を含むため固定版の実測記録としては未確認。
- 報告（未検証）: 【AC-22・差し戻しと再提出】旧Control Plane 26d9455のsrc/control-server/gate/human-gate-domain.ts:253,265はRETURN条件を記録し、未再提出中のAPPROVE/REJECTを拒否する。src/control-server/gate/human-gate-resubmission.ts:170は同じ承認者・条件・Evidenceを検査しOPENのまま条件を消すが、指定src/tests内でこの関数の呼出しを確認できたのはtests/unit/awop-09-19-c4-gate-decision-contract.test.ts:92などの試験だけである。旧Supervisorによる通常の再提出としては扱えない。
- 報告（未検証）: 【AC-22・Rust現行】Control Plane 81a55d6のcrates/awop-control-plane/src/human_gate_decision.rs:33,193,212,246はRETURN条件と判断履歴を保存し、再提出前の承認・却下を拒否する。human_gate_write.rs:52,93はRESUBMITを受け、human_gate_resubmit.rs:88,104,138,144,163,182でEvidence、version、現在の承認者を検査し、GateをOPENに保つ。ただし再提出者を現在の承認者に限定しており、Supervisorが別ユーザーとして提出する経路はこのコードでは確認できない。tests/browser_auth_http.rs:3297,3307,3311は不足Evidence拒否と再提出を扱うが、Supervisorによる対応Task作成からの一連の実行は証明しない。
- 報告（未検証）: 【Phase 1の扱い】仕様のdocs/dev/task-workflow-phase1-delivery-20261009.md:19-25はMap同期とFinalizer監査保存の拡充を次フェーズへ送り、Map未同期だけではImplementation DONEを止めない一方、未解決Human Gateなしを必須としている。この正式な延期範囲をAC-11・18・22のGateやCancel Review全体の延期と拡大解釈しない。
- 報告（未検証）: 【読取範囲の限界】仕様の要件本文はrequirements/12-acceptance-scenarios.md:137,239,283を参照した。指定固定版のControl PlaneとRunnerを中心に調べたが、Protocolの各consumer、Web表示、認可競合、Reservation・Leaseの全分岐、Revert後処理と各試験の実行条件は網羅していない。migration調査資料の多くは未追跡で、固定commitの証拠ではない。追加機能の提案は行っていない。

## Follow-up

- 残る受入条件を確定するには、指定commitのProtocol・WebとControl Plane／Runnerの入口から永続化・試験までを続けて照合し、各試験の必須DB条件と実行結果を確認する。
