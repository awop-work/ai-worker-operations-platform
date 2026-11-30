# test-case-audit2-cp-dashboard-and-approval-review-4 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-4
- Worker: slot-3
- Attempt: d5a6d91c-9510-420e-84eb-11b2f6b4749f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:14:53.482Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の24宣言を判定した。既存の実経路テストで観測を代替できるものは削除可とし、残りは対象の故障を検出するため残す。ファイル変更とテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts|37|削除可|未割当と再割当の承認者・履歴が欠落すると画面が誤表示するが、実経路の代替が両方を確認する|tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:434,495: 照合済み
- CASE|tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts|48|残す|保存済み承認者または履歴対象が欠落・不正なら表示を拒否し、不正な承認者を有効扱いしない|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:394,523,544: 照合済み
- CASE|tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts|54|残す|保存済み別名と明示nullが共存する場合の優先順位が変わると未割当が別人に見え、不正値も採用され得る|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:523: 照合済み
- CASE|tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts|79|残す|履歴の対象者省略とnullを区別し、不正値を拒否しないと担当変更履歴が誤表示される|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:394: 照合済み
- CASE|tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts|101|残す|未割当のOpen Gateで存在しない承認者を検索するとDashboard全体が失敗し、管理者が対応対象を見られない|src/control-server/persistence/project-dashboard-read-model-mapping.ts:592,609,621; spec/requirements/07-conflict-and-gates.md:301: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|64|残す|Evidence指定の差し戻しでコメントまたは必要Evidenceが履歴から失われると判断根拠を確認できない。近い実経路テストは必要条件を確認するが履歴の各値を確認していない|src/control-server/gate/human-gate-domain.ts:265; tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:463: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|79|残す|コメントだけの差し戻しで不要な条件が作られる、またはコメントが履歴から失われると再提出や判断確認が阻害される。実経路は空条件を確認するがコメント履歴を確認していない|spec/requirements/07-conflict-and-gates.md:303; tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:563: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|92|削除可|コメントだけで差し戻したGateがEvidenceなしで再提出できないと作業が停止するが、実経路で空Evidenceによる成功と条件解除を確認する|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:563,581: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|111|削除可|未割当後の旧承認者の判断、Adminによる再割当、履歴が壊れると権限または表示が誤るが、実経路で各結果を確認する|tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:434,477,495: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|139|残す|未割当Gateへの担当設定でMemberを許すと権限外の担当変更が成立する。この宣言はAdminの許可とMemberの拒否を直接比較する|src/control-server/gate/human-gate-authorization.ts:383; spec/requirements/07-conflict-and-gates.md:301: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|177|削除可|最小RETURN、Evidence付きRETURN、null担当変更、再提出の入力拒否は操作を止めるが、実経路で各入力の成功を確認する|tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:463,537,563,581,762: 照合済み
- CASE|tests/unit/awop-09-19-c4-gate-decision-contract.test.ts|214|残す|未割当Gateの公開レスポンスに保存済みraw reasonが混入すると非公開情報が漏れる。null表示だけの代替では漏出を検出できない|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:493; tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:448: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|113|残す|CSRF証明なしの削除が認証や削除に到達すると第三者から破壊操作を誘発できる|src/app/api/projects/[projectId]/route-implementation.ts:326; spec/requirements/02-project-access.md:127: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|140|残す|確認GETが現在のProject名・Versionを正しく返さないと最終確認や競合検出が機能しない|src/app/api/projects/[projectId]/route-implementation.ts:452,464; spec/requirements/02-project-access.md:129: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|158|残す|削除成功時に対象、操作者、確認Version、名前または世代が正しく渡らないと誤対象の削除や成功表示につながる。サービス単独のDBテストはHTTP引数の接続を代替しない|src/app/api/projects/[projectId]/route-implementation.ts:518,553; tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:430: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|192|残す|認可拒否を削除サービス呼び出し前に止めないとViewerがProjectを削除できる|src/app/api/projects/[projectId]/route-implementation.ts:518,523; spec/requirements/02-project-access.md:127: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|223|残す|古いVersion、名前不一致、実行中、重複の拒否が成功に変換されると未削除なのに成功と表示される|src/app/api/projects/[projectId]/route-implementation.ts:396; spec/requirements/02-project-access.md:129,131: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|253|残す|不正形式またはURLと本文のProject不一致を受け入れると意図しない対象への削除要求が通る|src/app/api/projects/[projectId]/route-implementation.ts:498; spec/requirements/02-project-access.md:127,131: 照合済み
- CASE|tests/unit/awop-09-23-project-deletion/route.test.ts|288|残す|認可結果が異なる対象・利用者・Role・操作・不正Versionを含む場合に読み取りや削除へ進むと権限境界が壊れる|src/app/api/projects/[projectId]/route-implementation.ts:256,452,518: 照合済み
- CASE|tests/unit/awop-runner-cli-chat.test.ts|49|残す|CLIの通常発言と質問回答の種別や質問IDが誤って保存されると質問と回答を結び付けられない|src/control-server/runner-transport/request-cli-conversation.ts:389,397; spec/requirements/03-request-contract.md:70,78: 照合済み
- CASE|tests/unit/awop-runner-cli-chat.test.ts|57|残す|所有者、Session、Runner、世代、Projectの不一致やBinding失効後に送信・読取を許すと他人の会話を変更または取得できる|src/control-server/runner-transport/request-cli-conversation.ts:170,190,209; spec/requirements/03-request-contract.md:134: 照合済み
- CASE|tests/unit/awop-runner-cli-chat.test.ts|72|残す|保存されたRunner対象やBindingの各不一致で送信・結果読取を止めないと失効済みRunnerが会話にアクセスできる。別のcontextテストはsendとreadを直接確認しない|src/control-server/runner-transport/request-cli-conversation.ts:209,389,407; tests/unit/cli-chat-intake.test.ts:126: 照合済み
- CASE|tests/unit/awop-runner-cli-chat.test.ts|95|残す|保存済みCommandのSession、世代、Request、所有者または入口が一致しないまま結果を読むと別操作の会話結果を公開し得る|src/control-server/runner-transport/request-cli-conversation.ts:407,412,421,430: 照合済み
- CASE|tests/unit/awop-runner-cli-chat.test.ts|117|残す|sendとresultのHTTP応答変換が壊れると送信済み、待機中、失効をCLIが区別できない。実経路統合テストは再送REPLAYを確認するため新規SENTの代替にはならない|tests/integration/cli-chat-intake.test.ts:122,126,129,132; spec/requirements/03-request-contract.md:80: 照合済み

## Findings

- 報告（未検証）: 削除可の判定は、引用した既存統合テストを維持することが前提。DB統合テストは環境条件によってskipされるため、実行時のskipを成功とは扱えない。
- 報告（未検証）: Project参加者削除の公開操作はProject削除とは別経路であり、参加者削除の統合テストだけではProject削除HTTPの認可・応答変換を代替できない。tests/integration/awop-09-23-member-removal/member-removal.test.ts:655,813
- 報告（未検証）: 指定の隔離環境がないためテストは実行せず、固定HEAD、テスト本体、製品経路、仕様および近い代替テストを静的に照合した。

## Follow-up

- なし
