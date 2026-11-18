# decision-review-cp-waiting-lease-semantic-remaining 実行Summary

- Task: decision-review-cp-waiting-lease-semantic-remaining
- Worker: slot-2
- Attempt: 0a013c5c-a82a-45fa-963b-dc20b1bdeb93
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T17:11:50.075Z

## 実行結果

静的比較の結果、挙動の回帰は確認されなかったが、要求された判断単位への整理には保守性上の問題が残る。対象受入の判定は別途必要。

## 変更Path

- なし

## 検証

- shasum -a 256 対象の旧版・現行版 source／unit test: 4ファイルとも契約に指定されたSHA-256接頭辞と一致。
- 旧版と現行版のsource／unit testの静的比較: 実施。テスト、build、DB、ネットワークは契約に従い実行していない。

## Findings

- 報告（未検証）: 保守性上の残件: src/control-server/task-assignment/queue/waiting-lease-release.ts:313-315、328-330、569-573 の commandSubjectMatches／resultSubjectMatches は、Project、Command／Operation、Task／Executionという別のidentity軸を一つの長いbooleanにまとめたままである。名前からどの不変条件が失敗したか、どの境界に新しいidentityを追加するかは読み取れない。Bridgeと永続化済みproofの検証は独立した信頼境界として維持しつつ、それぞれの内部でCommand／Resultの対応と対象Task／Executionの対応を意味単位に分けることを提案する。これは実行時の欠陥を確認したという指摘ではない。
- 報告（未検証）: 観察: proof subject、Claim／Execution／LeaseのownershipとRunner/sessionは旧版の一字段ずつのguardから関連するidentity集合へ整理され、generation、state、versionは別に判定されている。src/control-server/task-assignment/queue/waiting-lease-release.ts:262-267、405-411、430-439、474-502。個別のgenerationやversion guardはそれ自体が明確な判断であり、形式だけを理由にまとめる必要はない。
- 報告（未検証）: 観察: 変更箇所の逐次不一致guardは左から右への短絡評価を保つAND式に置き換わっており、比較したpropertyの順序と繰り返し読み取りは静的に一致する。Taskの追加のnull比較はproperty getterを読まない。proofでは欠落Command／ResultがSTOP_ACK_REQUIRED、Commandの不一致がSTALE、Resultの不一致がSTOP_ACK_REQUIREDとなる優先順位も維持されている。Bridgeはexpected Leaseの検証後、subject照合前にsafeSummaryを読み、後の受理判定でも再読する既存順序を維持する。
- 報告（未検証）: 観察: Bridgeの不一致・安全停止でない結果・Task不在／非WAITINGはnull、Execution／Claim／Leaseの不一致はSTALE、Lease不在はINVARIANTである。Release側はProject lock、proofの並行query、Task、Claim、Execution、Reservation、Leaseの順序と、HELD・未解放・identity・versionを条件とするCASを維持する。Claim、Assignee、Worktree参照、Execution、Reservationへの更新は対象関数にない。
- 報告（未検証）: テストの直接 coverage: tests/unit/awop-06-06-waiting-lease-release.test.ts:535-607 はproofの不一致、複数不一致時のCommand優先、および一例のgetter順序を確認する。同:672-777 は所有者不一致、Bridgeのnull／stale、safeSummary先読み、Claimの短絡を確認する。全getter経路や全優先順位の組合せを直接網羅するものではない。
- 報告（未検証）: DB上の制約: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:749-945 にはSafety Queue経由の解放、Claim／Reservation保持、不正proofの無書込み、更新済みLeaseのversion fencingがあるが、実DBテストは今回未実行であり、静的比較はlock競合、transactionの原子性や実行結果を証明しない。

## Follow-up

- なし
