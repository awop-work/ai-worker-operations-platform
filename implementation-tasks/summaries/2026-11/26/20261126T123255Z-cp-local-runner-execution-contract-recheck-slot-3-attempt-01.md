# cp-local-runner-execution-contract-recheck 実行Summary

- Task: cp-local-runner-execution-contract-recheck
- Worker: slot-3
- Attempt: 5d7c7a6b-b9b1-41a6-9261-6e853454f8d2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T12:32:55.027Z

## 実行結果

指定範囲を読み取り、Runner の入口・保存・応答と Web 手動 Finalizer を旧 TypeScript 実装と比較した。候補走査と未移行応答に実装上の差がある。成功結果再送と旧 digest の補正は Rust 側に既存実装があるため、未実装とは判定しない。正式 Ticket と実 DB での振る舞いは確認できておらず、修正要否の確定には追加検証が必要。

## 変更Path

- なし

## 検証

- 指定 read_scope と提示された requirements の関連箇所を静的に確認: 実施。書込み禁止のためテストや実 DB 操作は実行していない。

## Findings

- 報告（未検証）: 観察: commands/claim の Rust 実装は command_outbox の先頭 32 件をロックし、各候補の Lease・認可を確認してから SENT に更新し、対象がなければ EMPTY を返す。先頭 32 件が継続して不適格な場合、後続候補に到達しない構造である。旧実装は claimNext を呼び、Queue safety 行を最大回数まで読み飛ばす。候補選択の差が実際の欠陥になるかは旧リポジトリ層とデータ条件の確認が必要。根拠: crates/awop-control-plane/src/runner_task_command_claim.rs:88、:212、:280、src/control-server/runner-transport/task-transport.ts:1138。
- 報告（未検証）: 観察: messages は両実装とも入力と payload digest を検証し、処理成功時に 204 を返す。Rust は認証後、結果を種別に応じてトランザクション内で保存するが、対応外の workflow 分岐から Unmigrated が伝播すると 501 を返す。旧実装は result を ingress に渡し、分類されない処理失敗を 409 INGRESS_REJECTED に変換する。どの有効な旧 payload がその Rust 分岐に到達するかは未確定であり、単に 501 分岐があることだけでは互換性不具合と断定できない。根拠: crates/awop-control-plane/src/runner_task_liveness.rs:55、:104、:173、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:120、src/control-server/runner-transport/task-transport.ts:1177、src/app/api/runner/v1/messages/route.ts。
- 報告（未検証）: 観察: Finalizer claim は session、認可、現行 Execution と Snapshot を確認し、PENDING または同一 session の期限切れ CLAIMED 行を CLAIMED に更新する。delivery は保存済み command と結果を照合し、新規結果を保存する。保存済み同一 result ID・digest は DUPLICATE とし、ACCEPTED と DUPLICATE の成功結果の双方で後続復旧を呼ぶ。JSONB のキー順変更に対する旧 parser 順の digest 再構成と単体テストも既存である。根拠: crates/awop-control-plane/src/runner_finalizer_queue.rs:95、:236、:309、:402、:444。
- 報告（未検証）: 観察: Web 手動開始の旧経路は CSRF、Task Assignee 認可後に browser の expectedVersion または legacy の commandInput を受ける。Rust も同じ二つの入力形式を扱い、認可・前提条件を確認し PENDING command を保存する。legacy 再送は operation ID と command・digest・結果を照合し、未完了は 409 UNKNOWN、成功済みは 200 SUCCEEDED を返す。旧 queue-backed remote も Runner の結果到着まで UNKNOWN を返す。根拠: src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts、src/control-server/runner-transport/finalizer-command-queue-transport.ts:211、crates/awop-control-plane/src/browser_finalizer_start.rs:292、crates/awop-control-plane/src/browser_finalizer_legacy_start.rs:160。
- 報告（未検証）: 未解決: requirements/12-acceptance-scenarios.md:155 は手動操作にも同じ Snapshot 照合、操作 ID、再送、Audit、安全停止を要求する。一方 requirements/09-interface-and-artifacts.md:125 は一括手動操作の Runtime contract を後続 Ticket で確定するとしている。対象正式 Ticket と Audit 保存・production wiring の全経路を照合していないため、現在の API の差や一括操作の有無を受入違反とは判定しない。

## Follow-up

- 隔離 Test DB で、同一 Runner の先頭 32 件を不適格、33 件目を適格にした claim を検証し、旧 claimNext の候補選択と比較する。認可失効と競合時に不適格 command が送られないことも確認する。
- 旧実装が受理する workflow result の代表 fixture を messages に投入し、Rust の 204／409／501、保存内容、再送時の状態を比較する。
- 隔離 Test DB で Web 手動開始から claim、delivery、同一成功結果の再送までを通し、旧形式 digest の保存行、変更済み結果の拒否、Snapshot 失効と権限失効を確認する。正式 Ticket と実行環境の条件を確認してから実施する。
