# evaluator-error-outcome-design-review-20261109 実行Summary

- Task: evaluator-error-outcome-design-review-20261109
- Worker: slot-1
- Attempt: 250509be-44f1-45dc-9c5d-fe1358b701ac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T04:28:58.211Z

## 実行結果

読み取り専用で契約、主要な呼び出し元、受理順序、Runner transport の診断とトランザクション境界を確認した。両 Error family を明示的な検証結果に置き換える方針を提案する。ただし、全ヘルパーの例外経路と変更後の完全なコンパイル対象を検証していないため、具体設計と影響ファイルの確定には追加確認が必要。

## 変更Path

- なし

## 検証

- rg、sed、cat、find による指定範囲の読み取り: 実施。テスト、DB、ネットワーク、ブラウザー、実装は契約上実行していない。

## Findings

- 報告（未検証）: 観測: spec の implementation-tasks/04-workflow/tickets/AWOP-04-07-D0-evaluator-input-result-contract.md は、Execution／Contract Version の不一致拒否、AC ごとの追跡、判断不能や不要変更を合格にしないことを要求する。requirements/04-workflow.md の 7.1、7.6 は Evaluator の不合格時の再計画と検証記録を要求する。
- 報告（未検証）: 観測: src/control-server/workflow/evaluator-input/evaluator-input-contract.ts:800 の検証順は、入力形状・version・kind、識別子・Execution・Contract、Implementation Result と COMPLETED、Validation Result、Task・AC、Project／Repository／Task／Execution／Contract／AC／base commit／変更ファイル／scope の整合である。外部 validator の例外はそれぞれ固定の失敗コードに変換され、それ以外の想定外例外は既定の INPUT_INVALID になる。
- 報告（未検証）: 観測: src/control-server/workflow/evaluator-result/evaluator-result-contract.ts:512 は形状・version、埋め込み Input、AC 結果、評価項目、summary、集約結果と Validation gate、failure classification、resultId の順で検証する。埋め込み Input の失敗は INPUT_CONTRACT_INVALID/input に畳み込まれる。FAIL は INCONCLUSIVE より優先され、どちらも PASS に変換されない。
- 報告（未検証）: 観測: src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:197 は Input 検証後に Validation capability を照合する。accept は Input capability、Validation capability、Runner 実行、Result 検証、PASS、resultId、完全な Input 一致の順に拒否する。WeakMap／WeakSet による発行済み capability の確認と既存の失敗コードを維持する必要がある。
- 報告（未検証）: 観測: 実際の本番呼び出し元は evaluator-result-acceptance.ts、evaluator-replan/evaluator-replan-contract.ts:373、verification-snapshot/verification-snapshot-binding-contract.ts:553、task-workflow-production.ts:132、task-workflow-production-continuation.ts:163,436,444,505 と Result validator 内の Input 呼び出しである。前者の acceptance、replan、snapshot は検証失敗を独自の失敗へ変換し、production と continuation は例外伝播にも依存する。tests/helpers/verification-snapshot-acceptance.ts、tests/fixtures/task-workflow-provider.ts と複数の unit／integration fixture も呼び出す。
- 報告（未検証）: 観測: src/control-server/runner-transport/task-transport.ts:227,320 は両 family の全コードを診断許可リストに含め、例外の own data property code と continuation 例外の cause.code を反射的に読み取る。field はこの診断には含まれない。tests/unit/awop-04-13-result-continuation.test.ts:725 は、合成した例外の許可済み code も診断に表示される現在の挙動を確認する。guard の本番利用が少ないことはコードが未使用である根拠にならない。
- 報告（未検証）: 提案: 両 validator を { ok: true, value } | { ok: false, code, field? } に変更し、各内部検証を順序を変えずに明示的に伝播させる。既存の固定コード、field、正規化・freeze、外部 validator の例外の畳み込み、想定外例外の既定失敗を保持する。isEvaluatorInput／isEvaluatorResult は outcome.ok を返す。入力由来の例外の code や field を採用しない。
- 報告（未検証）: 提案: acceptance、replan、snapshot は outcome を直接判定し、現在の上位失敗への変換を保持する。production／continuation の例外がトランザクションを中断する箇所では、ローカルで生成した outcome に限り built-in Error を使う identity ベースの abort を用い、トランザクション外で安全な outcome に戻す。src/control-server/workflow/task-workflow-production.ts:229 は既に同一 Error の identity を照合する abort を使っており、失敗をトランザクション内で単に return して部分書き込みを commit しないことが必要。
- 報告（未検証）: 提案: transport の Evaluator 診断は、任意の thrown object のプロパティを検証結果として信頼せず、上記の信頼された outcome から固定 code を渡す。continuation step と causeCode の組み合わせも保持する。既存の汎用反射診断を一律に変更すると、合成例外を含む既存テストの観測結果が変わるため、この境界に限定した設計と互換性の確認が必要。メッセージ、raw cause、payload、識別子は診断へ追加しない。
- 報告（未検証）: 変更候補: src/control-server/workflow/evaluator-input/evaluator-input-contract.ts、evaluator-result/evaluator-result-contract.ts、evaluator-result/evaluator-result-acceptance.ts、evaluator-replan/evaluator-replan-contract.ts、verification-snapshot/verification-snapshot-binding-contract.ts、task-workflow-production.ts、task-workflow-production-continuation.ts、src/control-server/runner-transport/task-transport.ts、および直接呼び出す tests/helpers、tests/fixtures、unit／integration テスト。呼び出し元の検索結果は確認したが、変更対象のテスト全件を列挙・コンパイルしていない。
- 報告（未検証）: 推奨検証: tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts で全 code／field、複数不正時の優先順、proxy・accessor・例外を投げる入力、埋め込み Input の畳み込み、PASS／FAIL／INCONCLUSIVE、privacy、capability 偽造・不一致を検証する。awop-04-07-d1-replan-classification-stale、awop-04-08-evaluator-validation-contract-binding、awop-04-13-result-continuation と mock Evaluator integration で変換先、stale、診断の step／causeCode と漏洩防止を確認する。
- 報告（未検証）: 実 DB での最終確認候補: tests/integration/awop-04-13-result-continuation.test.ts の Evaluator PASS、失敗の再計画、未分類失敗による Result／Evidence rollback、および下流 enqueue 失敗時の rollback を専用 TEST_DATABASE_URL で実行し、認可失効・stale と安全な診断も確認する。同ファイルの DB テストは環境条件で skip され得るため、skip を成功として扱わない。

## Follow-up

- 実装前に各 validator の全 helper と例外 catch を個別に照合し、明示的 outcome への変換で最初の失敗と固定 field が一致することを確定する。
- transport の既存の汎用反射診断と、Evaluator 由来 outcome の信頼済み伝達を両立する具体的な adapter とその配置を確定する。現時点では実装・型検査による成立確認はしていない。
