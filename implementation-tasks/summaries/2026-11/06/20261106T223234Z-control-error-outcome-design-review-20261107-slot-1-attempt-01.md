# control-error-outcome-design-review-20261107 実行Summary

- Task: control-error-outcome-design-review-20261107
- Worker: slot-1
- Attempt: 8c16b791-2318-4608-959c-633ef9746a29
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T22:32:34.545Z

## 実行結果

プレーンな組み込み Error で再試行と診断を維持する設計は可能。ただし、既存 Error の own property、name、発行 identity を維持したまま装飾をなくすことはできない。指定範囲外の消費者契約を確認できないため、変更の安全性は確定できない。

## 変更Path

- なし

## 検証

- 指定された要件、先行レビュー、実装および unit test の静的調査: 実施。契約に従い、テスト実行、ファイル変更、Git・DB 操作、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測: evaluator-replan の fail は evaluator-replan-contract.ts:191、acceptance の fail は evaluator-result-acceptance.ts:112 にあり、後者は :222 に直接 factory を呼ぶ箇所もある。両 factory は code・field を own property に付け、defineErrorFamily が name と発行 identity を管理する（各ファイル :106、:64、src/shared/error-family.ts:2）。指定範囲内で predicate を使うのは unit test だが、範囲外の利用は未確認。
- 報告（未検証）: 観測: task-transport.ts:243-259 は acceptance の7 code と replan の10 code を許可し、:320-326 は own data property の code を読む。:340-355 は workflowStep の cause の own code を causeCode にする。production-continuation.ts:442 は replan を直接呼び、:203-206 は acceptance を workflowStep 内で呼ぶ。単純な throw new Error(message) への置換は診断を UNCLASSIFIED に変える。
- 報告（未検証）: 提案: 消費者変更が許される場合、既存 fail において組み込みの new Error(message, { cause: { code, field } }) を直接送出し、factory と対象 predicate を除く。task-transport の診断読取を明示的に変更し、直接 Error と workflowStep の cause 内の Error の双方から、その Error の cause にある code を既存許可リストで検証する。既存の own-code 読取は他のエラー系統に必要なので残す。field と message の内容も維持し、runner 例外と結果検証例外の変換（evaluator-result-acceptance.ts:250-262）を変えない。これはプロパティ配置、name、identity の変更であり、完全互換ではない。cause に構造化情報を載せる方式も消費側の分岐と検証が増えるため、これらの契約が変更できなければ現行構造を維持する。
- 報告（未検証）: 観測: cancel-terminal-application-repository.ts:238-263 は P2034、P2002、23505 の direct／meta.code と retryable を認識する。:756-760 は insert 競合を retryable persistence error に変換し、:814-824 は transaction を最大3回実行し、枯渇時は非 retryable persistence error を送出する。task-assignment/cancel-terminal-transaction.ts:183-270 は状態、履歴、Audit、application、通知を同一 transaction で扱い、transactionError へ例外を渡す。
- 報告（未検証）: 提案: cancel でも同じ Error.cause に安全な code・field・retryable のデータを置き、repository の retry 判定と task-assignment/cancel-terminal-transaction-input.ts:91 の判定をそのデータにも対応させる。DB の direct／meta.code と従来の retryable: true の入力判定は残す。失敗は transaction callback から必ず throw し、transaction-evidence.ts:40-49 で既存 transaction error の identity 保持と retryable 変換を維持し、:52-64 で transaction 全体を最大3回再試行する。競合時に DB の生例外をそのまま投げるだけでは repository の persistence code・message が変わる。transaction 内で失敗 outcome を正常 return するだけでは部分更新が commit され得る。
- 報告（未検証）: 未解決: Error.cause 方式は現行の own code・field・retryable、Error.name、発行 identity を変更する。特に repository の単独 create／read や exported predicate の指定範囲外の消費者がそれらに依存するか不明。安全な消費者変更を確認できるまでは、対象の既存 error family を残す必要がある。認可、capability 用 WeakMap／WeakSet、別系統の transaction error family は変更対象に含めない。
- 報告（未検証）: 実装時の重点検証: replan の stale code と acceptance の mismatch code が直接診断および workflowStep の causeCode に届き、既存の分類と情報制限を保つこと。cancel は direct／meta の各 DB conflict、既存 retryable 入力、非 retryable の即時送出、3回枯渇、transaction error の identity、実 DB 上の rollback と再試行後の一度だけの適用を確認する。requirements/04-workflow.md:59 の Evaluator 不合格時の Supervisor への復帰も維持する。

## Follow-up

- 実装前に、指定範囲外の evaluator／cancel error の公開・内部消費者について、own property、name、predicate identity の依存と変更可能性を確認する。
