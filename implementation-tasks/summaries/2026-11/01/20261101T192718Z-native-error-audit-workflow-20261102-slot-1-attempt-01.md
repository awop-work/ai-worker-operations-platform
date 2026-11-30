# native-error-audit-workflow-20261102 実行Summary

- Task: native-error-audit-workflow-20261102
- Worker: slot-1
- Attempt: 9b21fc83-4b2a-4fee-8ff4-c063958f3b20
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:27:18.238Z

## 実行結果

Workflow 内の Error 構築と主要な消費経路を部分調査した。実際に消費される分類と identity を確認した一方、全 family の消費者を追跡できていないため、未使用と証明できた削除候補はない。

## 変更Path

- なし

## 検証

- 読み取り専用の rg とソース確認: 実施。契約の制約に従い、テストは実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/workflow では 50 ファイルが defineErrorFamily を参照し、他にも Object.assign による Error 構築と、Error を throw するだけのローカル関数がある。これは調査の入口であり、全 factory・wrapper の完成した一覧ではない。
- 報告（未検証）: 消費済み: src/shared/error-family.ts:2 は発行した Error を WeakSet に登録し、is 判定を object identity で行う。name と code が同じ別の Error は同一 family にならず、この性質は tests/unit/awop-04-workflow-error-mapping.test.ts:22 でも確認されている。単純な native Error への置換は named consumer の挙動を変え得る。
- 報告（未検証）: 消費済み: src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:658 は family identity による再送出と、repository error の code による分類を行う。src/control-server/runner-transport/task-transport.ts:2715 は acceptance error とその cause の identity・code を見て persistence unavailable を判定する。
- 報告（未検証）: 消費済み: src/control-server/workflow/task-workflow-production-continuation.ts:42 の code と cause は、src/control-server/runner-transport/task-transport.ts:2781 で汎用的な Reflect.get と Error.cause により読まれる。named import の検索だけでは消費を判定できない。
- 報告（未検証）: 消費済み: src/control-server/workflow/integration-confirmation-web-operation.ts:388 は Integration Confirmation error の field をマッピングに使う。src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1049 は repository error の code と field を別の分類へ伝播する。
- 報告（未検証）: 観察・未確定: src/control-server/workflow/task-workflow-production-continuation.ts:62 と :516、src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:335 には native Error を throw するだけの wrapper がある。ただし、これらは stale execution、権限・assignee、Runner binding、restore generation、immutable result と receipt の照合を拒否するガードから呼ばれる。wrapper 自体の簡素化を検討する場合も、拒否条件と throw の位置を維持する必要がある。関連する stale Result のテスト例は tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:1204。
- 報告（未検証）: 要件上の根拠: requirements/04-workflow.md:83 は Run Controller に状態遷移と実行制約の管理を求め、requirements/05-local-runner.md:141 は受信のたびに対応関係と最新権限を確認するよう求める。Error 構築の変更でこれらの拒否や状態遷移を弱めてはならない。
- 報告（未検証）: 限界: 各 family の code、field、name、identity の全 named・generic consumer、全 wrapper と対応テストを網羅的には照合していない。したがって、残りの family は未使用ではなく未確定とする。

## Follow-up

- 各 factory の定義と throw-only wrapper を完全に列挙し、src と tests で named guard、Reflect.get、構造的な code・field 判定、cause、identity、name、message の消費を追跡する。
- 未使用と証明できた候補について、対応する source・test と維持すべき拒否条件、状態遷移、認可、外部エラー分類を個別に記録する。
