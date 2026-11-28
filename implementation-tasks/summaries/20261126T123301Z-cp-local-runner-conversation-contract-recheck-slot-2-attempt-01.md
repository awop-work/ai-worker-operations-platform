# cp-local-runner-conversation-contract-recheck 実行Summary

- Task: cp-local-runner-conversation-contract-recheck
- Worker: slot-2
- Attempt: d3dd002f-b7ea-4696-9985-60050869fe02
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T12:33:01.705Z

## 実行結果

読み取り専用の比較で、Runner 会話の認可に修正が必要な具体的差を確認した。approval、delivery／results、CLI task claim の再送・古い世代処理も一部確認したが、正式 Ticket と旧 transport 実装を照合できておらず、比較全体は未完了。

## 変更Path

- なし

## 検証

- 指定範囲のソースと requirements の読み取り: 実施。ファイル変更、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 【要修正・認可】Rust の approval は runner_conversation_context.rs:327-340 から authorize_project を通り、request_cli_approval.rs:69-147 で承認・監査・Command を保存する。しかし authorize_project の同ファイル:256-272 は REQUEST_CREATE の Permission 行の存在と version だけを確認し、enabled を確認しない。旧実装の request-production-composition.ts:393-405、:781-787 は enabled=false を拒否する。したがって権限を無効化しても有効な Membership と Runner 接続が残れば approval を保存できる。局所修正候補は現在の Permission の enabled を transaction 内で検証すること。次の検証は、Permission 無効化後の approval が拒否され、Approval・Audit・Command・Request 状態が変化しない DB テスト。
- 報告（未検証）: 【要修正・結果適用】runner_conversation_delivery.rs:264-276 も REQUEST_CREATE の Permission の enabled を確認せず、同:311-348 で結果に応じた状態変更と APPLIED 保存を行う。delivery と results は同じ handler を使う。Permission 失効後の未適用結果を反映し得るため、現在の認可条件を保存前に確認する必要がある。次の検証は、発行後に Permission を無効化した結果を両入口へ送信し、状態と結果記録が変わらないことを確認する DB テスト。
- 報告（未検証）: 【要確認・再送時の認可】runner_conversation_delivery.rs:228-246 は完全一致の APPLIED 結果に対して、同:264-285 の Membership・Permission・選択 Runner 検査より先に DUPLICATE を返す。認証と世代確認は先に行うが、Project 権限失効後の同一再送も成功応答になり得る。状態を再適用する挙動ではないため、旧 transport と正式契約を照合して修正要否を判断する。検証では権限失効前に適用した結果の再送応答と DB 不変性を確認する。
- 報告（未検証）: 【観察・初期計画再送】同一の APPLIED 結果は DUPLICATE として再適用を避ける。初期計画については runner_conversation_delivery.rs:311-323 に既存 graph の再利用処理があるため、単に再送対応を追加すべきだとは結論しない。
- 報告（未検証）: 【観察・CLI task claim】runner_task_receipt.rs:153-175、:300-339 は接続・Binding を確認後、既存 Operation の内容不一致を拒否し、旧 generation または INVALIDATED を OPERATION_STALE として扱い、完全一致を DUPLICATE とする。新規受領は同:364-419 で適格性・空き枠・受領上限を確認して保存する。旧 cli-task-receipt-production.ts:440-474、:1230-1244 にも内容と generation の照合があり、この範囲では追加修正を断定しない。次の検証は復元後の旧 Operation 再送、および受領解除後の再送が Execution を復活させない DB テスト。
- 報告（未検証）: 【未確定・読み取り権限】旧 request-production-composition.ts:781-785 は CLI 読み取りに PROJECT_VIEW、書込みに REQUEST_CREATE を選ぶ。一方 Rust の runner_conversation_context.rs:190-200、:222-228、:491 は読み取りにも authorize_project の REQUEST_CREATE を使う。両 Permission の組合せで応答が異なり得るが、正式契約に照らした修正要否は未確認。PROJECT_VIEW と REQUEST_CREATE の有効・無効を組み合わせた context／result 読み取りテストが必要。

## Follow-up

- 正式 Ticket と対象の旧 Runner transport 実装を、許可された読み取り範囲として提供し、approval の再送応答と権限失効時の DUPLICATE 応答の契約を照合する。
