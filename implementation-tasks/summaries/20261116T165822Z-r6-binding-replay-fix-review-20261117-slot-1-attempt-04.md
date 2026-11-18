# r6-binding-replay-fix-review-20261117 実行Summary

- Task: r6-binding-replay-fix-review-20261117
- Worker: slot-1
- Attempt: 39d3eba8-b134-4ecb-b9ba-6732897a14aa
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-16T16:58:22.126Z

## 実行結果

v5 は安全な完全修正として採用できません。Remote の観測後にも別の Journal instance の mutation が完了し得るため、受理済み rejection と後続 success の競合を防げません。既存の reconciliation 経路も、その競合を解消できることは確認できませんでした。新しい public API や Operation Journal の再設計を伴わない完全修正は、この調査範囲では示せません。

## 変更Path

- なし

## 検証

- 指定 patch、Runner、Protocol、Control Plane、Ticket と要件の読み取り: 静的レビューを実施。指定どおりテスト、DB、サービス、外部接続、Git mutation は実行していません。

## Findings

- 報告（未検証）: [P1] 観測後に完了する並行 mutation を排除せず rejection を再送する — [local path omitted] OID の PRESENT、または Revert Request の ABSENT を観測した直後に、別 instance が既に開始した mutation が完了し得ます。Operation Journal の mutationQueue は instance ごとで、各 instance は独立に NEW を得られます（awop-runner/src/journal/operation-journal.ts:284、:351）。そのため観測は rejection が操作全体に対して確定的だった証拠になりません。patch の並行テストは mutation 完了後の再観測を確認していますが、観測後・送信前に mutation が完了する順序を確認していません。
- 報告（未検証）: [P2] 旧 rejection record は再送できない — [local path omitted] postState に reasonCode しか保存しないため（awop-runner/src/cancel/remote-cancel-finalizer.ts:585）、旧 record は rejectedCommand の照合で常に null になります。intentCommand が dispatchAttemptId を保存済み Result から補っていること（同:215）も踏まえると、旧 record から rejection 時の完全な command provenance を安全に復元できるとは限りません。新 record の canonical command 比較は異なる target や attempt を遮断しますが、旧 record の問題は解決しません。
- 報告（未検証）: 既存の Close/Delete reconciliation は、通知消失を RECONCILIATION_REQUIRED とし、解消には保存済み SUCCEEDED Result と期待状態の Evidence を要します（awop-control-plane/src/control-server/workflow/finalizer/remote-cancel-close-delete-state.ts:197、:309）。既存 Result と異なる後続 Result は RESULT_CONFLICT です（同:381）。authority も confirmed observation、digest、SUCCEEDED を要求し（awop-control-plane/src/control-server/persistence/remote-cancel-handoff-authority.ts:415）、terminal transaction は検証済み Evidence を待ちます（awop-control-plane/src/control-server/task-assignment/cancel-terminal-transaction.ts:143）。契約に記載された既存のローカル DB テスト結果では、期限前の同一 rejection replay は受理される一方、後続の異なる success は競合し、その Evidence もロールバックされます。したがって、その Evidence を使う reconciliation が自動的に進むとは言えません。
- 報告（未検証）: Session 無効化について、候補は binding 解決後と観測後に isCurrent を確認し、loop も送信前に確認します（patch:79、awop-runner/src/runtime/remote-cancel-loop.ts:144）。ただし Session の確認は、別 instance ですでに開始された Remote mutation の排他や完了証明にはなりません。変化済み Remote、binding 不可、旧 record は候補上 pending のままであり、安全側に停止しますが、完了の解決にはなりません。

## Follow-up

- 必要な境界は、rejection を確定・再送する時点で同一 operation の他の mutation が存在せず、今後も完了しないことを保証する権威ある排他または完了情報、もしくは受理済み rejection 後の実 Remote 状態を安全に確定し、後続 success と Evidence の競合を解消できる既存の権威ある経路です。旧 record はその provenance を持たないため、新記録への印付けだけでは遡及的に証明できません。どちらを既存境界で実現できるかは、指定範囲の証拠だけでは確定できません。
- 解決方針の検証には、旧 record、command の各 identity と target の相違、Remote 状態変化、各 await 中の Session 無効化に加え、2 instance で観測後に保留中 mutation を解放して rejection を受理させ、その後の success・Evidence・handoff・terminal の実 DB 遷移を確認するテストが必要です。Ticket は Operation Journal と terminal transaction の再設計を対象外としています（AWOP-07-12-R6-production-remote-cancel-transport.md:73）。
