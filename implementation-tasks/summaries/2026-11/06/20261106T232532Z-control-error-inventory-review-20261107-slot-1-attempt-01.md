# control-error-inventory-review-20261107 実行Summary

- Task: control-error-inventory-review-20261107
- Worker: slot-1
- Attempt: d6501dff-e97d-4aea-ac5f-e8aaab98c5ac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T23:25:32.884Z

## 実行結果

調査は一部完了です。Control Plane の src における Object.assign と新規組み込み Error の組み合わせは 99 occurrences / 97 files でした。途中の進捗報告で述べた 102 は複数行マッチを行数として数えた誤りです。安全に一括削除できるまとまった範囲は、今回の証拠だけでは確定できませんでした。

## 変更Path

- なし

## 検証

- src 内の Object.assign(new 組み込み Error(...)) を正規表現で検索し、ファイル単位でマッチ数を集計: 99 occurrences / 97 files。正規表現による字句検索であり、別名や別構文の間接生成は対象外。
- Workflow の失敗コードとメッセージを Control Plane の src、tests/unit、tests/integration、および Runner・Web の src、Protocol 内で検索: Control Plane の production consumer とテストを確認。他の 3 repository の検索対象では該当なし。generic handling による消費がないことまで証明する検索ではない。
- テスト実行: 未実行。読み取り専用のレビューであり、実装や DB 接続は行っていない。

## Findings

- 報告（未検証）: 観測: 単純な throw-only wrapper でも metadata が不要とは限らない。src/control-server/persistence/repository-ownership/github-branch-verification.ts:18 の code は src/app/api/projects/[projectId]/settings/route-implementation.ts:412 で 422 と 503 の振り分けに使われる。tests/unit/awop-repository-branch-verification.test.ts と tests/unit/awop-09-19-c5-automation-settings-api.test.ts がそれぞれ生成側と API 側のテスト所有者である。
- 報告（未検証）: 観測: src/control-server/request/conversation-reply-recovery.ts:26 の stale wrapper の code は src/app/api/projects/[projectId]/requests/route-implementation.ts:171 の generic code 分岐に該当し、tests/integration/awop-09-21-c14/conversation-delivery.test.ts:640 も検証する。retry の transaction 内で失効や権限を確認しており、単に native Error に置き換えると HTTP 分類や rollback の境界を変えるおそれがある。
- 報告（未検証）: 観測: src/control-server/workflow/finalizer/finalizer-automatic-trigger.ts と finalizer-settings-execution.ts の predicate と code は、src/app/api/runner/v1/finalizer/route.ts:306 および src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:262 の production 分岐で使われる。tests/unit/runner-availability-module-boundary.test.ts の factory・identity 検査だけを根拠に削除対象と判断してはならない。src/shared/error-family.ts は WeakSet による発行元 identity を使うため、code が同じ任意の Error と等価ではない。
- 報告（未検証）: 観測: src/control-server/workflow/task-workflow-production-continuation.ts:48 の wrapper は code と cause を付ける。src/control-server/runner-transport/task-transport.ts:310 と :2851 はそれらを診断と persistence unavailable の判定に使い、allowlist を介して cause の code を扱う。tests/unit/awop-04-13-result-continuation.test.ts と tests/integration/awop-04-13-result-continuation.test.ts が該当する。wrapper の削除は分類と機微情報の露出を変え得るため保留する。
- 報告（未検証）: 未解決候補: 同 continuation.ts:305 は supervisor replan 拒否時の throw に条件付き code を付け、呼び元の workflowStep が cause として包む。accepted.code が前記の generic cause 分類で到達可能か、また他の caller が観測するかを確認できていないため、不要な metadata と断定できない。
- 報告（未検証）: 観測: src/control-server/persistence/task-impact-workflow-contract.ts:94 の family は、task-impact-workflow-repository.ts:111 などで既知例外を再送出し、:171 では null に変換する。analysis/task-impact-workflow.ts:122 も predicate を使う。unit test の identity assertion とは別に production の分類が存在するため、そのまま native Error に置換する提案は安全ではない。
- 報告（未検証）: 未完了: 99 occurrences の全ファイルを consumer の有無で分類しておらず、指定の requirements と AWOP-10-35 ticket との照合も未完了。入力検証順序、transaction rollback、redaction と実際の test owner を備えた、十分な大きさの安全な cleanup group は確定していない。

## Follow-up

- 残る発生箇所について creator、predicate、code・field・retryable・name・identity と generic error handling を追跡し、指定 requirements と ticket に照合する。その上で 4 repository の consumer 検索と、入力検証順序・rollback・redaction の確認を完了してから、native Error へ直接置換できる範囲を決める。
