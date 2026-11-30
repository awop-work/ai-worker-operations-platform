# test-case-audit2-cp-dashboard-and-approval-review-3-small-2 実行Summary

- Task: test-case-audit2-cp-dashboard-and-approval-review-3-small-2
- Worker: slot-1
- Attempt: 9fa3e3df-db75-408e-8f00-8eb4a5a37698
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:33:50.000Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定16宣言を静的に照合した。実際のHTTP入力と製品経路における回帰、近い代替、テスト専用の入力を区別した。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-19-c27-initial-analysis-route.test.ts|74|残す|認証済みRunnerのclaimと結果送信で、認証主体またはメッセージの引渡しが壊れると初期解析が進行・保存できない。近い統合テストは認証とtransportを直接呼び、両HTTP入口の配線を通さない|src/app/api/runner/v1/initial-analysis/claim/route.ts:15、src/app/api/runner/v1/initial-analysis/messages/route.ts:29、tests/integration/baseline-analysis-api/production-flow.integration.test.ts:445、requirements/09-interface-and-artifacts.md:87: 静的照合
- CASE|tests/unit/awop-09-19-c27-initial-analysis-route.test.ts|97|残す|失効Credential、Session不一致、古い世代では認証がnullを返す。3入口のいずれかがそのまま処理を進めると不正なclaim・結果・進捗を受け入れ得る|src/control-server/runner-transport/runner-authentication.ts:547、src/app/api/runner/v1/initial-analysis/claim/route.ts:28、src/app/api/runner/v1/initial-analysis/messages/route.ts:44、src/app/api/runner/v1/initial-analysis/progress/route.ts:28: 静的照合
- CASE|tests/unit/awop-09-19-c27-initial-analysis-route.test.ts|116|残す|Bearer欠落と認証基盤例外で拒否・障害応答を返す。progressの近いテストはBearer欠落を検査するが、claimとmessageの異なる障害応答は検査しない。テスト名と異なり無効Credentialのnull応答は97が検査する|src/app/api/runner/v1/initial-analysis/claim/route.ts:15、src/app/api/runner/v1/initial-analysis/messages/route.ts:29、tests/unit/initial-analysis-progress.test.ts:106: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|147|残す|Task DetailからのGET、操作名変換とVersionを伴うPOST、クライアント指定operationIdの拒否を検査する。配線が壊れると表示・手動実行または操作IDのサーバー管理に影響する。DB統合テストの通常操作はclient-supplied ID拒否を代替しない|src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:223、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:381、tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:818、requirements/09-interface-and-artifacts.md:77: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|211|残す|CSRF欠落と非AssigneeのPOSTを拒否する。DB統合テストは非Assigneeを代替するが、CSRF欠落を検査しない。CSRF判定が壊れると別サイトから操作を起動され得る|src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:319、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:362、tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:861: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|240|削除可|ポートがVersion競合または前提条件不成立を返す際のHTTP 409とエラーコードは同ファイル288の表が同じPOST入口で検査する。この宣言は実際のdispatch不存在を検査していない|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:240、tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:288、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:381: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|272|削除可|Commit完了後のPush再開とDraft PRの順序違反は、DB統合テストが同じ製品入口を通し、後続Git呼出しの有無まで検査する。代替の統合テストには専用DBが必要|tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:910、src/control-server/workflow/finalizer/finalizer-production-composition.ts:763、requirements/09-interface-and-artifacts.md:77: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|288|残す|Version競合、処理中、安全停止、サービス不可などのポート結果と予期しない例外をHTTPへ変換する。分類が崩れるとBrowserが再試行や停止を誤認する|src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:239、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:385: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|308|削除可|負Versionの成功DTOとアクセス時に例外を投げるProxy配列をモックが直接返すケース。製品compositionは内部状態を先に正規化し、不正状態や例外を失敗として返すため、この成功DTOは通常の製品経路から到達しない|src/control-server/workflow/finalizer/finalizer-production-composition.ts:740、src/control-server/workflow/finalizer/finalizer-browser-contract.ts:350、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:453: 静的照合
- CASE|tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts|322|残す|古いVersion、操作不可、実行中または安全停止を判定する分岐が壊れると、競合表示や後続操作の停止に影響する。OTHER操作を直接渡す部分と複合状態の優先順位はHTTPでは入力検証や正規化を経るため、その部分だけで必要性を判断しない|src/control-server/workflow/finalizer/finalizer-browser-contract.ts:325、src/control-server/workflow/finalizer/finalizer-production-composition.ts:763、requirements/04-workflow.md:176: 静的照合
- CASE|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts|67|残す|Bindingの許可・参照・失効とVersion転送、共有応答にローカル情報を含めないことを検査する。配線が壊れると利用許可の管理や安全な表示に影響する|src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:453、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:510、requirements/05-local-runner.md:50: 静的照合
- CASE|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts|156|残す|親テスト末尾はREVOKEのVersion欠落を実際のJSONで拒否する。欠落を許すと失効時の競合検査に必要なVersionを渡せない。子宣言182の入力群とは別の検査|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:194、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:370、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:520: 静的照合
- CASE|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts|182|残す|null、文字列、負数、小数、範囲外Versionや余分なキーは実際のJSONから到達し、拒否が壊れると不正な許可・失効入力がポートへ渡る。undefined、NaN、Infinityの直接fixtureはJSONで表現できないため、それ自体を根拠にはしない|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:168、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:370、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:491: 静的照合
- CASE|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts|202|削除可|JSON解析結果をProxyに差し替え、プロパティ読取順を検査する。通常のHTTP JSONはProxyやgetterを生成せず、読取順そのものによる利用者影響は確認できない。到達可能な不正値の拒否は156・182が検査する|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:214、tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:156、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:491: 静的照合
- CASE|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts|240|残す|実JSONのlocalPath追加とCSRF欠落を拒否する。余分なキー拒否は182と重なるがCSRF拒否は別の製品入口条件。なお認証モックがnullなので、このテスト単独ではCSRF判定を外した場合のmutation到達までは証明しない|src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:477、tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:182、requirements/05-local-runner.md:50: 静的照合
- CASE|tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts|290|残す|認可結果のProject、利用者、操作またはRoleが要求と食い違う場合の読取・変更停止を検査する。認可連携の不整合を受け入れると他Projectや他利用者のBindingへアクセスするおそれがある|src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:201、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:453、src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:501、requirements/02-project-access.md:113: 静的照合

## Findings

- 報告（未検証）: 判定は静的調査に基づく。指定の制約に従いテストや実App、DBは実行していない。
- 報告（未検証）: C32の272行を削除する場合の代替は専用テストDBを必要とする。統合テストがskipされた実行を代替検証の成功とは扱えない。
- 報告（未検証）: C33の156行は親テスト、182行はその中の子テスト宣言として別々に判定した。

## Follow-up

- なし
