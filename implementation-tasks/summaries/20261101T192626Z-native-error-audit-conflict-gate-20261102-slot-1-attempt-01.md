# native-error-audit-conflict-gate-20261102 実行Summary

- Task: native-error-audit-conflict-gate-20261102
- Worker: slot-1
- Attempt: ac1d81b9-b2d4-4ff2-9225-710b39365817
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:26:26.306Z

## 実行結果

Conflict と Human Gate の対象ディレクトリで13の Error family と直接生成される5件の Error を確認した。複数の identity、code、field の実利用を確認した一方、全呼出経路と API・DB 境界の追跡は完了していないため、family 全体を削除可能とは判定しない。

## 変更Path

- なし

## 検証

- 対象ディレクトリおよび src/tests の静的検索と関連コードの読取: 実施。テスト実行は禁止されているため未実行。
- requirements/07-conflict-and-gates.md および関連 TypeScript・保守性・テストの Skill の読取: 実施。要件上、承認者の権限、再提出、競合の再判定、古い判定結果の拒否を維持する必要がある。

## Findings

- 報告（未検証）: 観察：src/shared/error-family.ts は生成した Error の identity を WeakSet に記録し、guard は name や code の一致ではなく発行済み identity を判定する。単純な new Error への置換は guard の結果を変える。
- 報告（未検証）: 実利用：src/control-server/conflict/conflict-input.ts:87,226,635,732,740 は入力検証の factory と fail 系 wrapper を持つ。同:732 では guard を false への変換に使用し、src/control-server/conflict/conflict-snapshot.ts:375 では guard 後の code と field により Project scope と参照整合性の失敗を振り分ける。tests/unit/awop-07-01-conflict-input.test.ts:47,136 が guard を検証する。
- 報告（未検証）: 実利用：src/control-server/conflict/conflict-snapshot.ts:99,162,169,176,183,190,197,823,836 の family は、同:821-836 の transaction catch で既知の失敗を再送出し、未知の失敗を READ_FAILED に変換する。tests/integration/awop-07-01-conflict-snapshot-read.test.ts:409 と tests/integration/awop-07-01-conflict-input-scope.test.ts:532,561 が identity を確認する。
- 報告（未検証）: 実利用：src/control-server/conflict/conflict-decision-application.ts:161-177,188-343 の validation family は同:276-278 で既知例外を再送出する。src/control-server/workflow/execution-management-read.ts:658 はこのエラーだけを待機条件として扱い、src/control-server/task-assignment/task-state-repository.ts:1159 と src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:522 はそれぞれ lifecycle 不許可と claim 不適格に変換する。tests/unit/awop-07-03-conflict-decision-application.test.ts:285,288 は name も確認する。
- 報告（未検証）: 実利用：src/control-server/gate/specification-conflict-gate-repository.ts:53-65,117-118,372-378 の factory と fail wrapper は、transaction の catch で既知の repository error を維持し、Prisma P2002/P2034 を状態競合、その他を store unavailable に分類する。同:540,680 が catch の入口である。この分類と transaction の失敗を維持する必要がある。
- 報告（未検証）: 実利用だが変更余地は未確定：src/control-server/conflict/conflict-review-runner-recovery.ts:53-64,149-161,259 は独自 family と guard を持ち、binding の catch で発行済み例外を再送出し、それ以外を invalid に変換する。identity や元の分類が外側で観測される経路は未追跡である。
- 報告（未検証）: テストで分類を消費：src/control-server/conflict/conflict-decision.ts:81-94,140-144 は factory と fail wrapper を持ち、tests/unit/awop-07-03-conflict-decision.test.ts:206-315 は guard と code を検証する。production 側の一般的な catch や code 読取を含めた追跡が不十分なため、未使用とは判定しない。
- 報告（未検証）: テストで分類を消費：src/control-server/conflict/conflict-review-contract.ts:109-110,194-198 と src/control-server/conflict/uncertainty-routing-contract.ts:29-42,118-119,439-471 の family は、それぞれ tests/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts:127-167、tests/unit/awop-07-04-routing-contract.test.ts:99、tests/integration/awop-07-04-supervisor-proposal-routing.test.ts:130-192 で guard と code を検証する。production 境界での消費は未確定。
- 報告（未検証）: テストで identity を消費：src/control-server/gate/human-gate-approver.ts:55-70,92-93、human-gate-resubmission.ts:38-67,119-120、human-gate-domain.ts:105-118,140-141 は factory と fail wrapper を持つ。tests/unit/awop-07-07-c1-approver-resubmission.test.ts:137-152,222-246 は AI 等の承認者拒否、再提出条件、承認後再確認を検証し、tests/unit/awop-07-07-c0-human-gate-domain.test.ts:38-64 は不正な承認者・遷移を検証する。production の一般 catch と境界での metadata 消費は未確定。
- 報告（未検証）: 未確定：src/control-server/conflict/specification-conflict-decision.ts:31-69,203-207 と conflict-gate-control.ts:33-65,155-159 は code・field 付き factory と fail wrapper を持つ。後者の factory は specification-conflict-production-adapters.ts:44 と src/control-server/request/request-production-composition.ts:149 からも呼ばれる。tests/unit/awop-09-21-c5-conflict-gate-control.test.ts:408-437,469-513 は DB 競合、Project 越境、version race、必要な effect port の不在を扱うが、全経路での分類消費は未追跡である。
- 報告（未検証）: 直接生成：src/control-server/gate/specification-conflict-gate.ts:35、src/control-server/conflict/uncertainty-routing.ts:84、conflict-review-trigger.ts:106、conflict-eligibility-contract.ts:145 は TypeError を直接送出し、conflict-semantic-impact.ts:305 は Error を直接送出する。独自 factory は介在しない。これらの上位 catch や name・message の消費は未追跡である。
- 報告（未検証）: 提案：identity、code、field、name が実際に使われる箇所は分類と失敗時の処理を維持する。guard の名前による検索だけで未使用と断定せず、呼出元から generic catch、API 応答、transaction の error mapping まで追跡してから、不要な構築や wrapper の削減範囲を決める。現時点で demonstrably unused と判定できる family はない。

## Follow-up

- 未確定の各 family について、呼出元から production composition、generic catch、API・DB error mapping までの経路と、name・message・code・field・identity の文字列参照を追跡する。
- 削減候補が確認できた場合は、該当 source と behavior test を対応付け、認可、Project scope、stale/version race、transaction rollback、失敗分類を維持する検証を選ぶ。
