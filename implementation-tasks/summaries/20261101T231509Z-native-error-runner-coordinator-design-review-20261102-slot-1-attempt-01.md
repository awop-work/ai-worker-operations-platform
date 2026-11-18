# native-error-runner-coordinator-design-review-20261102 実行Summary

- Task: native-error-runner-coordinator-design-review-20261102
- Worker: slot-1
- Attempt: 4a9503b5-6b3a-4877-b5e1-8878fdd25edf
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-01T23:15:09.445Z

## 実行結果

既存のエラー観測可能性とコールバックの再送出を厳密に保ったまま、付加プロパティのない組み込み Error だけに置き換えることはできない。型付き結果への移行には呼び出し側の契約変更が必要であり、既存の throw・Error identity・name・code を保つ変換を境界に置くなら、カスタム Error の構築は残る。

## 変更Path

- なし

## 検証

- shasum -a 256 src/runtime/cli-task-coordinator.ts src/runtime/cli.ts src/runtime/cli-task-coordinator-state.ts: 指定された owner、CLI、persistence の各ハッシュ接頭辞はすべて一致。
- rg による RunnerCliTaskCoordinatorError と guard、coordinator 呼び出し元の検索: 指定された runner の src と tests を静的調査。ファイル変更、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: src/runtime/cli-task-coordinator.ts:29-90 のファクトリは組み込み Error に固定 message、name、code を付ける。guard は name や message を検査せず、同一 realm の instanceof Error と許可された code の組み合わせで判定する。したがってコールバックが独自に作った該当 Error も認識され、固定 message と異なる場合もある。
- 報告（未検証）: 観測事実: 同ファイル:412-414、:612-614、:803-805、:882-884 は guard が認めた Error を同一オブジェクトのまま再送出する。特に execution.stop、waiting.setWaiting、finalizer.start、decisionAnswer.answer 由来の Error も対象となる。一方、persist の save 失敗は常に WAITING_STATE_UNCONFIRMED に変換される（:618-628）。認可 callback の例外は FINALIZER_NOT_AUTHORIZED、結果 callback の例外は DELIVERY_FAILED、sink の例外は waiting 設定後 DELIVERY_FAILED になる（:657-666、:775-815）。この非対称性と元の Error identity は、message の一致だけでは再現できない。
- 報告（未検証）: 観測事実: claim/session は :581-595、:896-932 で検証され、通知送信の前後にも claim と session が再検証される（:640-675）。不一致時の stop と waiting の失敗は元の SESSION_STALE を置き換え得る（:597-615、:645-650）。Finalizer は decision pending、claim、session、command の project/task、認可、結果の command 対応を順に確認し、結果受領後にも session を確認する（:464-481、:769-819）。この順序と失敗時の副作用を維持する必要がある。
- 報告（未検証）: 観測事実: 通知は claim と保存済み provenance を照合し、同じ ID の異なる内容を拒否する。decision では stop と waiting/persist の後に journal write、persist、delivery、markSent が続き、未送信分は replay される（同ファイル:678-755）。enqueue は失敗後も後続 mutation を実行可能にする（:569-575）。decision answer は pending、journal、operation ID、provenance を検証し、成功時に markAnswered するが pending を解除しない（:822-893）。永続 journal の read/write/markSent はそのまま例外を伝播し得る一方、markAnswered 失敗は DECISION_ANSWER_FAILED に変換される。永続化実装の原子的置換と排他更新は src/runtime/cli-task-coordinator-state.ts:338-407 にある。
- 報告（未検証）: 観測事実: 本番の src/runtime/cli.ts:189-200 は finalizer と answer に委譲する。task-answer は例外を CLI の汎用失敗に変換し（:895-905）、最外層は認識した RunnerCliError 以外を安全な汎用 message に変換する（:801-805、:945-948）。claim の bind/persist は src/runtime/main.ts:1210-1230、restore は :1191-1202、通知購読は :1014-1022、:1278-1293 にある。CLI の通常表示は coordinator の name/code/message に依存しないが、直接利用者は返された例外を観測できる。tests/integration/parent-cli-task-gate/parent-cli-runner-http.ts:490-501 は guard と code に依存し、tests/unit/awop-09-22-c3-runner-cli-coordinator.test.ts:160-188 も guard と code を検査する。調査範囲内では name を判定する呼び出し元は見つからなかったが、公開された Error の name 自体は観測可能である。
- 報告（未検証）: 提案: 要求が『ユーザー定義 class を除去』なら、現在の実装はすでに class ではなく組み込み Error を返しており、挙動変更は不要。要求が『ファクトリと code/name 付与も除去』なら、まずコード分類を明示的な結果型に移し、CLI、通知購読、integration harness、同期 API、注入 callback の契約と失敗変換を一緒に変更する必要がある。しかしこれは既存 API の reject/throw と callback Error の identity を変えるため、完全な挙動維持とは両立しない。従来の外部契約を維持する互換境界を残す場合、その境界では現在と同じ code/name 付き Error の構築と guard が必要になる。
- 報告（未検証）: 検証提案: 方針決定後、src/runtime/cli-task-coordinator.ts と必要な利用側を対象に、callback が既知 code の Error を異なる name/message で投げた場合の同一性、未知 code の変換、各 callback の異なる catch、session 送信前後の変更、認可拒否、answer 後の pending 維持、journal と persistence の失敗・再試行を tests/unit/awop-09-22-c3-runner-cli-coordinator.test.ts、tests/unit/awop-09-22-c5-d3/task-decision-answer.test.ts および既存 persistence テストで確認する。integration harness の code 分類も契約変更時には更新・検証する。

## Follow-up

- 『custom Error construction の除去』が既存の組み込み Error への name/code 付与も禁止するのか、また直接利用者の throw・name・code・callback Error identity を変更可能なのかを決定する。これらをすべて維持し付加プロパティも禁止する条件は両立しない。
