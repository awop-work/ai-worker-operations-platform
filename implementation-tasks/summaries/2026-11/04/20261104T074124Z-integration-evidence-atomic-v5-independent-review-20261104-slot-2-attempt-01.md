# integration-evidence-atomic-v5-independent-review-20261104 実行Summary

- Task: integration-evidence-atomic-v5-independent-review-20261104
- Worker: slot-2
- Attempt: d90e065f-ce14-484d-bca7-d3918b3af0d5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T07:41:24.836Z

## 実行結果

静的確認の結果、前回の2件のうち、Result保存とCommand acknowledge後のfake commit失敗による復元は検証されている。後段認可拒否のテストはEvidenceとsafety queueの書込み後に権限を失効させるが、認可拒否そのものの完了経路を通ったことまでは立証していない。

## 変更Path

- なし

## 検証

- 指定された要件、Ticket、前回Reviewと対象ソースの静的確認: 実施。制約に従いテスト、DB、ネットワーク、live transportは実行していない。

## Findings

- 報告（未検証）: 【未解消・P2】tests/unit/awop-05-11-c1-task-transport.test.ts:1286-1290の注入は、Evidenceとsafety queueが各1件になってからpermissionをnullにし、同:1370-1372は拒否と全stateのsnapshot復元を確認する。ただし、command-result-repository.ts:296-304では認可拒否後にAudit追加があり、Audit失敗でも例外となる。同テストのtransaction fakeにはAudit delegateがなく、拒否の診断やAudit成功を確認していないため、Audit追加失敗によるrollbackと、Audit成功後のAUTHORIZATION_DENIEDによるrollbackを区別できない。Audit追加を成功させるfakeと失敗境界または原因のassertionが必要。
- 報告（未検証）: 【確認した事実】task-transport.ts:2874-2925は同一Serializable transaction内で最終scope認可、Evidence保存、safety queue投入、Result記録時認可と保存をこの順で行う。command-result-repository.ts:394-404はResult作成後にCommandをacknowledgeする。
- 報告（未検証）: 【前回のcommit後失敗の指摘は対応済み】テスト:1327-1337はtransaction callback完了後、Evidence・Result・safety各1件とCommandのACKNOWLEDGEDおよびacknowledgedAtを観測してからfake commit例外を投げ、catchでsnapshotを復元する。同:1373-1376は例外と観測、およびCommandのversionを含むstate全体の復元をassertする。
- 報告（未検証）: 【成功と再送】テスト:1377-1382は失敗ケース後の成功と同一メッセージの再送がともに受理され、Evidence・Result・safetyが各1件に保たれることを確認する。Evidenceはfake portであり、実Evidence repositoryの冪等性をこのテストだけでは証明しない。
- 報告（未検証）: 【残る範囲】前回Reviewが追加で提案したResult IDまたはsequence衝突の後段rollbackは、この入口テストにはない。実DBのrollback・競合・commit失敗とlive transportは未検証。

## Follow-up

- 後段認可拒否のケースでAudit追加成功を再現し、AUTHORIZATION_DENIEDに起因する拒否と全state復元を検証する。
- Result IDまたはsequence衝突後の入口rollbackを別途検証する。実DBとlive transportの検証は許可された環境で行う。
