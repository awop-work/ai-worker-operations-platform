# integration-evidence-atomic-v4-independent-review-20261104 実行Summary

- Task: integration-evidence-atomic-v4-independent-review-20261104
- Worker: slot-2
- Attempt: 301e808c-d87c-4ef1-80e4-c5f2e64b3b97
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T07:22:27.004Z

## 実行結果

指定範囲のソースとテストを読み取り専用で確認した。元のC8指摘は、ローカルで確認した通常Result経路の実装上は解消されている。ただし、追加された入口テストには、後段の認可拒否・衝突とResult保存後の失敗を検出するための不足が残る。実DBや実際の通信経路の動作は判定していない。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、既存・追加テストの静的確認: 実施。制約に従い、テスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 【P2: 回帰テスト不足】tests/unit/awop-05-11-c1-task-transport.test.ts:1340 の再認可失敗は、Evidence書込み前のauthorizeScopedMessageを拒否する。一方、src/control-server/runner-transport/task-transport.ts:2905 のResult記録時認可や、src/control-server/persistence/command-outbox/command-result-repository.ts:350 のResult ID・sequence衝突はEvidenceとsafety queueの後に評価される。これらの拒否で両方が復元される入口テストを追加すると、書込み後の失敗を正常returnしてしまう回帰を検出できる。
- 報告（未検証）: 【P2: 回帰テスト不足】tests/unit/awop-05-11-c1-task-transport.test.ts:1301 のResult保存失敗はResult追加とCommand acknowledgeの前に発生する。fakeは:1317でCommandを含めた状態を復元するが、現行ケースは変更済みCommandの復元を検証していない。Result保存・acknowledge後の失敗を注入し、Evidence、Result、safety queue、Commandがすべて元に戻ることを確認するケースが必要。
- 報告（未検証）: 【確認した事実】task-transport.ts:2867-2870は通常Result経路でstatusとsequenceをEvidence保存前に検証する。同:2874-2953では最終スコープ再認可、transaction-bound Evidence、safety queue、transaction-bound Result保存が同じSerializable transactionに入る。Evidence例外、summary不正、Result認可拒否・衝突・保存例外は外側transactionまでthrowされる。したがって、元の『Evidence確定後に不正Resultや認可失効で後段が失敗してEvidenceが残る』経路は、確認範囲の実装上は閉じている。
- 報告（未検証）: 【確認した事実】task-transport.ts:1149-1161はprincipalとメッセージの同一性およびpayload digestを検査する。同:2080以降と:2362以降はRunner Session、Project／Repository／Task／Execution、Binding、権限、Commandのscopeを検査する。Evidence repository:380-392はWAITINGを非保存で返し、:397-474はEvidence ID衝突を拒否し同等Evidenceを重複として扱う。Result repository:350-375は同一Resultの再送とID・sequence衝突を区別する。非Integration CommandはEvidence portを呼ばず既存の通常Result経路を通る。
- 報告（未検証）: 【テストの限界】追加テストは不正status・負sequence、最終スコープ再認可失敗、Evidence書込み後の例外、Result create失敗、成功と同一再送を入口から検査する。fakeは例外時に状態を復元し、Evidence書込み後の例外とResult create失敗を実際に注入している。ただしEvidence port自体はfakeであり、実Evidence repositoryとの結合、実DBのrollback・競合・commit失敗、live transportを証明しない。WAITINGとEvidence衝突はrepository単体テストにあるが、今回の追加入口テストでは扱っていない。
- 報告（未検証）: 【構成】追加は既存のtransport入口テストとfixtureの近くにあり、今回の追加によって役割を失った旧経路は確認範囲で見当たらない。ファイルは大きいが、今回の限定された追加だけを理由に分割を欠陥とは判断しない。

## Follow-up

- Evidenceとsafety queueの書込み後にResult記録時認可を拒否するケース、およびResult IDまたはsequence衝突のケースをtransport入口で検証する。
- Result保存とCommand acknowledge後の失敗を注入し、fake transactionによる全状態の復元を検証する。
- 別途許可された環境で、実DBの後段失敗・認可失効時rollback、競合およびcommit失敗を検証する。
