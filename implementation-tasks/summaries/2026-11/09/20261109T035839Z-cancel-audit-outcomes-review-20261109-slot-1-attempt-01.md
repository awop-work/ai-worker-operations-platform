# cancel-audit-outcomes-review-20261109 実行Summary

- Task: cancel-audit-outcomes-review-20261109
- Worker: slot-1
- Attempt: 4af56ea4-c573-47e4-8e33-6a0840107905
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T03:58:39.979Z

## 実行結果

10件の候補ファイルと前後のスナップショットを照合し、影響する呼び出し元、監査失敗時のトランザクション、および追加テストを静的に確認した。診断に関する具体的な欠陥を2件確認した。

## 変更Path

- なし

## 検証

- candidate.patch の SHA-256 確認: 指定値 a70b6652b1a811db3275a270c31335ab27de2c2632d2640f4e6aab1bc93baadc と一致。
- テスト、DB、ブラウザ、ネットワーク: 契約に従い実行・接続していない。Coordinator が報告した focused tests 22件と前後比較23ケースの成功も、今回独立には検証していない。

## Findings

- 報告（未検証）: [P2] トランザクション側が例外を置き換えた場合、別の失敗を監査入力エラーと誤分類する。after/src/control-server/task-assignment/task-state-repository.ts:1643 では試行ごとの auditFailure を保存し、:1663 では捕捉した例外との対応を確認せず callback へ渡す。例えば transactionRunner が監査検証例外を捕捉後に rollback 失敗など別の例外を送出すると、after/tests/load/database-fair-dispatch-cancel-diagnostics.ts:42 は実際の transactionFailure より auditFailure を優先する。runner が同じ試行内で operation を再入・再実行した場合も同様に古い結果が残り得る。外側の serialization retry ごとには値が初期化されるが、試行内での例外置換や再入は防げない。提案: トランザクションの実際の失敗に監査検証結果を安全に対応付けられる場合だけ分類し、対応が確定しなければ元の失敗として報告する。未信頼の例外プロパティによる識別は使わない。
- 報告（未検証）: [P2] 診断 callback が後続の例外内容を変更できる。after/src/control-server/task-assignment/cancel-state-machine.ts:1685 は可変の audit オブジェクトを callback に渡した後、同じオブジェクトの code と field を再読込して例外を構築する。Readonly は実行時の保護ではないため、直接の呼び出し元が callback 内で field を書き換えると任意の文字列が例外メッセージに入り、getter を定義すれば別の例外にも置き換えられる。提案: callback に渡す値と例外構築に使う値を分離し、後者には callback 実行前に確定した安全な値を使う。

## Follow-up

- after/tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:470 と after/tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:33 の追加検証に加え、例外置換、同一試行内の再入、serialization retry 後の失敗、callback による値の変更・例外送出を検証する。
- after/tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:378 は append 失敗と入力検証失敗を実 DB で起こし、Task・Claim・Lease・Execution・履歴・Audit の状態を確認する設計だが、このレビューでは実行していない。最終 combined pass で専用 DB を使い skip なしで確認する。
- 通常の入力では、両 reason の検証順と不一致時のエラー、terminal の不正 reason の優先、監査 append 前の検証、append 例外の伝播は前後で維持されている。実 DB での rollback と競合時の挙動は静的調査だけでは確定していない。
