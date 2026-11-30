# decision-review-cp-confirmation-consumed-remaining 実行Summary

- Task: decision-review-cp-confirmation-consumed-remaining
- Worker: slot-2
- Attempt: b40999be-89ab-4c29-9a11-1daa477d89cf
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T17:55:18.858Z

## 実行結果

静的比較では、変更による動作の差は確認されませんでした。一方、今回の整理後も二つのクロージャに異なる判断軸が混在しています。これは保守性上の指摘であり、確認済みの実行時欠陥ではありません。

## 変更Path

- なし

## 検証

- sha256sum と before/current の diff: 指定された before source、current source、verification unit test の SHA-256 はすべて契約記載値と一致。差分は assertConsumedRecord 内の条件のグループ化のみ。
- 対象ソース、D2 Ticket、要件、ユニット・Integration Test の静的確認: 読み取りのみ実施。契約に従いテスト、ビルド、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 【保守性】src/control-server/confirmation-code/confirmation-code-verification-port.ts:569 の hasMismatchedIdentity は userId の一致と restoreGeneration の一致をまとめており、名前から復元世代の検査が見えません。同ファイル:572 の hasInvalidConsumedState は CONSUMED 状態と code generation の正整数検査をまとめており、状態と世代の判断が区別されません。Project・invite・email は hasMismatchedInviteBinding にまとまっています。最小の改善案は、評価順を保ちつつ user／restore generation と consumed state／code generation の判断をそれぞれ読めるようにすることです。各フィールドを機械的に独立ガードにしたり、新しい抽象化を導入したりする必要はありません。
- 報告（未検証）: 【動作比較】元の OR 列と現在の遅延クロージャは、projectId、inviteId、canonicalEmail、userId、restoreGeneration、status、Number.isSafeInteger(generation)、generation < 1 の順で評価し、各プロパティの読み取り回数と短絡順も同じです。同じ invariant violation を throw し、成功時は同じ record を返します。呼び出しは Audit Append より前のままです（同ファイル:560、:654）。これはソースの静的比較による結論です。
- 報告（未検証）: 【境界とテスト】D2 Ticket は同一境界での認証済み identity・invite・project、旧世代の拒否、一回限りの消費、Audit 失敗時 rollback を要求します。lifecycle の verification は最新 record の identity と使用可能状態を確認し、consume 後にも状態・identity・世代・attempt count を検査します（src/control-server/confirmation-code/confirmation-code-lifecycle.ts:609）。verification unit は正常な消費、境界拒否、identity mismatch、Audit 失敗を、lifecycle unit は再利用拒否と世代結合を扱います。今回の式の意味を変えない整理に対して、追加テストが必須となる具体的な新しい挙動は確認できませんでした。
- 報告（未検証）: 【検証の限界】tests/integration/awop-02-06-confirmation-code.test.ts:610 と :699 には専用 DB での同時消費と Audit 失敗時 rollback のケースがありますが、実行には明示的な opt-in と専用ローカル awop_test DB が必要です。D2 Ticket に過去の成功記録はありますが、今回の内容に対する実行結果ではありません。静的確認やメモリ上の unit test だけでは DB の競合・rollback を証明できません。
- 報告（未検証）: 【構成】変更は既存関数内に限定され、役割を失った旧経路は差分内に確認されませんでした。ファイル分割を求める具体的な理由も確認されませんでした。

## Follow-up

- なし
