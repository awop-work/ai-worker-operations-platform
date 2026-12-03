# parity-safety-heartbeat-consumers 実行Summary

- Task: parity-safety-heartbeat-consumers
- Worker: slot-1
- Attempt: fe284392-f8bb-4bf4-95fc-dc4adda020af
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:27:03.137Z

## 実行結果

旧 Safety Queue と配布 Rust の heartbeat 経路を照合した。通常の Rust HTTP 経路は認証後にセッションを直接更新するが、旧 Worker が行う heartbeat snapshot の検索・version 単位の acknowledge・再起動後の再取得は接続されていない。旧 Worker の heartbeat 処理自体は no-op であり、この差だけをもってセッション更新の消失とは断定できない。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、CI と関連要件の読み取り: 静的に照合。テスト実行は依頼されておらず、実行していない。

## Findings

- 報告（未検証）: 要件: requirements/13-decisions.md:145 と requirements/10-deployment-and-quality.md:116 は、認証・入力検証後の永続化と、Heartbeat／Lease 失効を扱う常駐 Liveness Worker を定める。
- 報告（未検証）: 作成と更新: 旧 queue-safety-persistence.ts:585 は入力と現行 generation、CONNECTED セッション、非 REVOKED Runner を確認し、runner_sessions の時刻と version を更新する。heartbeat 専用の command_outbox 行は作らず、session ID と generation の安定ハッシュを operation ID とする（同ファイル:211、:652）。一方、通常の旧 HTTP 経路も task-transport.ts:3355 でセッションを直接更新する。
- 報告（未検証）: 配布 Rust の通常 HTTP 経路は runner_task_liveness.rs:105、:157、:291 で認証・digest 検証後にセッションを直接更新し、実行中の lease heartbeat では lease も更新する。同じ時刻以前の heartbeat はセッション version を増やさない。受信の再試行は同ファイル:128 で DB 競合時に最大 3 回行う。送信者が別時刻に再送した場合は、新たな受信時刻として更新され得る。
- 報告（未検証）: 旧 Worker の検索と acknowledge: queue-safety-persistence.ts:359 は現行 generation、CONNECTED、非 REVOKED、version > 0 のセッションを古い順に候補化する。同ファイル:411 で処理済み version 以下と in-flight を除外し、queue-repository.ts:1244 の通常 heartbeat handler は no-op、:1371 で acknowledge version をプロセス内に記録する。再起動後はこの記録が失われ、保存済み snapshot が再取得される。
- 報告（未検証）: 配布 Rust の Worker: main.rs:120、:352 は通常サービスで lease_expiry_worker を起動するが、同 Worker の lease_expiry_worker.rs:227 は LeaseExpiry だけを検索する。liveness.rs:107 に heartbeat の recover 関数はあるものの、指定範囲の Rust 本体では呼び出されず、テストからのみ使用される。したがって旧 Worker の snapshot dispatch、version acknowledge、再起動後の再取得は通常構成に存在しない。旧 handler は no-op なので、現物から確認できる差は Worker 処理と観測可能な dispatch の欠落であり、追加の業務上の副作用の欠落は確認できない。
- 報告（未検証）: 旧検索の壊れた条件: queue-safety-persistence.ts:415 は DB の LIMIT を適用した後に acknowledge 済み version を除外する。古い acknowledge 済みセッションが空き容量分を占め続けると、後続の未処理セッションを候補化できない。同ファイル:483 の split Worker では LeaseExpiry が先に容量を使うため、残容量がない場合も heartbeat 候補は取得されない。
- 報告（未検証）: 不整合な保存状態: 旧検索は CONNECTED を確認するが closed_at を条件に含めない（queue-safety-persistence.ts:375）。Rust の未接続 recover と record は closed_at IS NULL を要求する（liveness.rs:75、:111）。CONNECTED と closed_at 設定が併存する不整合行は旧検索だけが候補に含める。
- 報告（未検証）: 旧 Safety marker の outbox 行については、旧検索が PENDING／SENT の HEARTBEAT marker を取得し得る（queue-safety-persistence.ts:287）。ただし heartbeat dispatch は session snapshot 形式の payload と安定 operation ID を要求する（同ファイル:251、:488）。それに合わない行は invariant error になる。今回確認した旧 heartbeat 作成経路はその outbox 行を生成しないため、実際にそのような永続行が存在するとは断定できない。Rust の SafetyKind に HEARTBEAT はなく（safety_outbox.rs:9）、同種の outbox 行を復旧対象にしない。
- 報告（未検証）: 検証範囲: crates/awop-control-plane/tests/liveness_database.rs:7 は単独の record／recover 関数について並行更新と再接続後の取得を確認し、.github/workflows/ci.yml:133 は専用 DB でその ignored テストを実行する構成である。このテストは配布プロセス内で heartbeat Worker が recover を呼ぶことや、旧 Worker の acknowledge・再取得を検証していない。

## Follow-up

- 提案: 旧 snapshot dispatch と再起動後の再取得が移植要件として必要かを確定し、必要なら配布プロセスの Worker wiring と、acknowledge 済み行による検索の飢餓を含む専用 DB 検証を行う。
- 未解決: HEARTBEAT marker を持つ旧 command_outbox 行が移行対象データに実在するかは、今回のソース調査だけでは確認できない。
