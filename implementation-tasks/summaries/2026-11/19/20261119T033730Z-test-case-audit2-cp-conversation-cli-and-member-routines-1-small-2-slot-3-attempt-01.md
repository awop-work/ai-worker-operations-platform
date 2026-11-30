# test-case-audit2-cp-conversation-cli-and-member-routines-1-small-2 実行Summary

- Task: test-case-audit2-cp-conversation-cli-and-member-routines-1-small-2
- Worker: slot-3
- Attempt: 5e318d11-4692-46cc-81ae-89b7549c94b1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:37:30.269Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で全13宣言を確認した。11宣言は検証対象として残す判断、2宣言は公開経路での到達性を確認できず未判定とした。読み取り専用で調査し、テストや実アプリは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。
- CASE|tests/integration/awop-09-21-c2/request-plan-control.test.ts|295|残す|会話から承認済み初期計画を作る際の再送・並行作成・省略IDを含む複数シナリオを実DBで検証する。破損すると計画やTaskの重複、依存関係の欠落、異なる提案の誤受理が起こる。宣言内の各シナリオは個別に異なるため一括削除できない。|tests/integration/awop-09-21-c2/request-plan-control.test.ts:499,525,582,602,651; src/control-server/request/request-production-composition.ts:723; spec/requirements/03-request-contract.md:70: 静的照合
- CASE|tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts|352|残す|仕様競合時に元Requesterを承認者としてGateを保存し、再処理で同じGateを再利用する。破損すると判断者の誤りや重複Gateが起こる。|tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:359,365,379; src/control-server/conflict/conflict-gate-control.ts:255; spec/requirements/07-conflict-and-gates.md:156: 静的照合
- CASE|tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts|388,460|未判定|テストは内部Repositoryに異なるProjectContextとcandidateまたはdecisionを直接渡す。ガードが壊れると境界を越えたGate操作の防御が失われ得るが、この不一致を現行公開入力から作れるか、上流が必ず排除するかを確認できていない。削除判断には両分岐の公開入口からdecision生成までのProject IDの由来と、同等の境界検証の照合が必要。|tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:395,468; src/control-server/gate/specification-conflict-gate-repository.ts:375,512; src/control-server/conflict/conflict-gate-control.ts:242,255; src/control-server/conflict/specification-conflict-production-adapters.ts:305: 静的照合。公開入力からの到達性は未確認。
- CASE|tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts|406|残す|Project Admin向け判断のGate保存と再処理時の再利用を実DBで検証する。破損すると管理者への判断先や理由が失われ、重複Gateが生じ得る。ただしこのテスト単独では既存Gateからのエスカレーション履歴を証明しない。|tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:417,425,444; src/control-server/conflict/specification-conflict-production-adapters.ts:305; spec/requirements/03-request-contract.md:64; spec/requirements/07-conflict-and-gates.md:166: 静的照合
- CASE|tests/integration/awop-09-21-c6-d0/human-gate-route-projection.test.ts|14|残す|保存済み仕様競合Gateの推薦・根拠・影響・承認者を一覧APIで返す。シリアライズが壊れると利用者が判断材料を受け取れない。近接する承認者の単体テストは競合固有の3項目を一覧応答で確認しない。|tests/integration/awop-09-21-c6-d0/human-gate-route-projection.test.ts:40,71; src/app/api/projects/[projectId]/human-gates/route-serialization.ts:449,471; tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts:40; spec/requirements/07-conflict-and-gates.md:166: 静的照合
- CASE|tests/integration/awop-09-21-c8-control-manual-integration.test.ts|317|残す|手動統合確認から認証済みRunner結果、Evidence保存、再送・失効・不正結果の拒否までを実DBで照合する。破損すると未確認の統合をEvidenceとして受理したり、重複保存したりする。|tests/integration/awop-09-21-c8-control-manual-integration.test.ts:317,400,417,460,473,485,549; src/control-server/runner-transport/task-transport.ts:2887; spec/requirements/12-acceptance-scenarios.md:23: 静的照合
- CASE|tests/integration/awop-09-22-c2-d1/task-read.test.ts|482|残す|CLI Task読取で割当本人の結果、Project不一致、Membership失効、Session失効と受領副作用なしを実DBで検証する。破損すると権限喪失後の情報露出や読取による意図しない状態変更が起こる。Membership失効はSQLで模擬しており、公開メンバー削除・Project削除操作そのものを検証したものではない。|tests/integration/awop-09-22-c2-d1/task-read.test.ts:491,500,511,562,582; src/control-server/runner-transport/task-transport.ts:3604; src/control-server/task-assignment/cli-task-read-production.ts:770; spec/requirements/02-project-access.md:89; spec/requirements/06-task-assignment.md:29: 静的照合。公開削除操作からの連携はこの宣言の検証範囲外。
- CASE|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts|473|残す|認証済みRunnerの判断待ち通知をTask・Execution・履歴へ反映し、Lease保持と機微な通知内容の非保存を確認する。破損すると正式状態がCLIと食い違う、または生の判断内容が保存される。|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:478,492,511,529; src/control-server/runner-transport/task-transport.ts:2995,3015,3138; spec/requirements/05-local-runner.md:153: 静的照合
- CASE|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts|538|残す|別Project通知と接続し直した後の旧Session通知を拒否し、Task状態が変化しないことを検証する。破損すると無関係または古いRunnerが正式状態を変更できる。|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:543,555,567,573; src/control-server/runner-transport/task-transport.ts:2154; spec/requirements/05-local-runner.md:121,153: 静的照合
- CASE|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts|583|残す|同一通知の再送は冪等に受理し、同じ識別子で内容を変更した通知は拒否する。破損すると履歴の重複や改変イベントの受理が起こる。並行競合の624行とは順次再送と内容改変の観測が異なる。|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:587,591,608,624; src/control-server/runner-transport/task-transport.ts:2169,3132: 静的照合
- CASE|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts|624|残す|同一Taskに異なるIDのWAITINGイベントが同時到着した際、正式遷移と履歴が一度だけ成立することを実DBで検証する。破損すると二重遷移や履歴の不整合が起こる。ID生成は呼出しごとにUUIDを使うため、583行の同一イベント再送とは異なる。|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:70,624,629,633,646; src/control-server/runner-transport/task-transport.ts:3132,3145: 静的照合
- CASE|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts|654|残す|CLIの未回答判断がありLeaseを保持する状態で再開要求を拒否し、Task・Execution・Leaseを維持する。破損すると利用者の判断前に作業が再開する。473行は待機への遷移を検証するが再開要求を送らない。|tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:473,654,660,669,687; src/control-server/task-assignment/cli-task-receipt-production.ts:1383; spec/requirements/05-local-runner.md:153: 静的照合

## Findings

- 報告（未検証）: 対象テストにはDBを直接更新して失効状態を模擬する箇所があり、公開メンバー削除やProject削除を実行した結果として同じ状態・権限になることまでは確認できない。
- 報告（未検証）: C5のProject不一致2宣言は内部防御を検証しているが、その不一致が現行公開経路で発生し得るか未確認のため、削除可否を保留した。

## Follow-up

- C5の2分岐について、公開入口からcandidate／decisionとProjectContextが生成されるまでのIDの由来を追跡し、到達性と代替テストを確認する。
- 必要に応じ、公開メンバー削除・Project削除後のCLI読取や認可失効を検証する既存テストを、削除操作の実装経路と照合する。
