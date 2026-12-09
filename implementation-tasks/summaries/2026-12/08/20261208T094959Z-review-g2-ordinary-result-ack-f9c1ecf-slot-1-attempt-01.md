# review-g2-ordinary-result-ack-f9c1ecf 実行Summary

- Task: review-g2-ordinary-result-ack-f9c1ecf
- Worker: slot-1
- Attempt: 867918bd-0977-4e02-898b-5889d2fb9d9d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:49:59.272Z

## 実行結果

通常 Result の新規受理と認可済みの完全一致再送では、送信元 Command の ACK を同じトランザクションで確定すべきです。Rust の通常 Result 実装には ACK がなく、受理済み Result を持つ過去の SENT 行も再配信候補になります。最小の対処は受理時の ACK と、過去行に対する Command 単位の配信抑止です。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: Control Plane の HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5 を確認。テストは契約に従い実行していない。
- git rev-parse HEAD; git status --short -- requirements/05-local-runner.md requirements/06-task-assignment.md: 仕様リポジトリは 1b4d7967a89e55a57ed8a07c58ef19822430d8a9。対象仕様ファイルに未コミット差分なし。

## Findings

- 報告（未検証）: 観測・仕様: 仕様 1b4d7967 の requirements/05-local-runner.md:141-143 は受信ごとの権限確認、失効済み Runner・旧 Execution の更新拒否、指示・結果の再送による重複処理の防止を要求する。同一トランザクションでの ACK 自体はこの箇所の明文ではなく、以下の既存実装と整合性から導かれる不変条件である。
- 報告（未検証）: 観測・既存契約: Control Plane 3b8ce968 の src/control-server/runner-transport/task-transport.ts:2910-2963 は通常 Result をトランザクション内の repository に渡す。同じ版の src/control-server/persistence/command-outbox/command-result-repository.ts:318-388 は新規作成と完全一致の既存 Result の双方で acknowledgeResult を呼ぶ。command-outbox-delivery.ts:320-355 は SENT のみを ACKNOWLEDGED にし、時刻と version を更新する。認可・適用判定は重複判定に先立つため、失効した再送まで成功させる意味ではない。
- 報告（未検証）: 観測・不具合: crates/awop-control-plane/src/runner_task_plain_result.rs:155-167 は完全一致の既存 Result で直ちに成功し、177-199 は新規 Result を保存するが、いずれも Command を ACK しない。runner_task_command_claim.rs:108-114,225-258 は期限を過ぎた SENT を候補とし、権限・Lease 条件を通れば再送する。したがって、受理済み Result が存在しても条件が継続する間は Command を再配信し得る。TypeScript 側の command-outbox-delivery.ts:206-228,258-295 にも同様の結果存在確認のない再送選択がある。
- 報告（未検証）: 提案・新規受理: Rust の通常 Result について、既存の認可・identity・exact-match 検査を維持し、新規保存後と完全一致再送の成功前に、project、command、operation、execution、session、restore generation を絞った SENT→ACKNOWLEDGED を同一トランザクションで行う。既に ACKNOWLEDGED なら冪等に扱い、予期しない状態や競合は成功扱いしない。acknowledged_at は sent_at 以上とする必要がある（prisma/migrations/00000000000029_awop_09_02_durable_command_outbox/migration.sql:20-25）。
- 報告（未検証）: 提案・過去行: 配信時に、期限切れ SENT に対して同一 project・command と operation、execution、session、generation、payload digest が一致する永続 Result を確認し、該当 Command のみ再配信から除外する。ロックと候補上限を考慮し、結果付き行が候補の先頭 32 件を占有して後続を飢餓させない位置で判定する。ACK への修復を行う場合も同一行に限定し、現在の権限や世代の検査を緩和しない。新規受理時の修正だけでは過去行は修復されない。
- 報告（未検証）: 観測・互換性: operation_results の一意制約は project・command・result_sequence 単位であり、同じ Command に異なる sequence の Result を保存できる（prisma/migrations/00000000000001_awop_table_definitions/migration.sql:782-785）。TypeScript repository は異なる sequence を扱える一方、Rust の通常 Result は同一 command_id の既存行を検索し、完全一致１件以外を拒否する（runner_task_plain_result.rs:155-167）。この既存差異は具体的な互換性問題であり、今回の配信抑止を Execution や operation 全体に広げて兄弟 Command を抑止してはならない。
- 報告（未検証）: 観測・影響範囲: workflow replay は永続 Result に加え独立した結果・継続 Evidence を検証し、EXPLORE／IMPLEMENTATION に限り ACK する（runner_task_workflow_replay.rs:59-75,306-325）。全 Result に一律の早期 ACK や配信抑止を適用すると、その別経路の継続条件を迂回し得るため、過去行の処理を通常 Result と判別できる範囲に限定する必要がある。また lease_store.rs:110-117,140-155 は対象 Command の状態・現在 generation・最新 Execution 等を検査する。ACK 後にこの SENT 専用検索を利用する他の処理への影響は、指定スコープだけでは呼び出し経路全体を確認できない。
- 報告（未検証）: 提案・最小テスト: 実 DB を使い、新規受理と完全一致再送で Result と ACK が原子的に確定すること、ACK 更新失敗時のロールバック、異なる Result や失効・別 session／generation の拒否、受理済み過去 SENT の再配信抑止、Result のない期限切れ SENT の再送、兄弟 Command と新 generation が影響を受けないこと、並行 claim／受理および候補上限での進行を確認する。workflow・STOP の結果を誤って通常 Result と判定しないケースも必要。
- 報告（未検証）: 未解決: TypeScript repository の command-result-repository.ts:397-408 は一意制約競合後にトランザクション外で一致を読み DUPLICATE を返すが、その分岐自体に ACK はない。競合元が必ず ACK を同時確定するか、過去 SENT 行との組み合わせを含めて検証が必要。通常 Result と他の Result 種別を永続データだけで安全に識別できる条件も、実装時に確認が必要。

## Follow-up

- なし
