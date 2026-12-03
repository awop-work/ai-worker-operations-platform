# review-latest-plan-consumers-dec03n 実行Summary

- Task: review-latest-plan-consumers-dec03n
- Worker: slot-1
- Attempt: 3d6e8631-bd06-44f4-a85d-f9bf8eca9948
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T02:38:25.760Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースおよび既存照合記録を調査した。最新 Plan の選別順は確認した Rust の SQL と一致する。一方、競合対象が一意に決まらない場合の旧判断と Rust の処理には差があり、製品経路の最終結果の比較は未確認。旧 read/readTask の全製品利用元と Rust の対応関係も確定できなかった。

## 変更Path

- なし

## 検証

- git show / git grep on 26d9455 and 81a55d6; parity records inspection: 指定範囲の固定版ソースと既存照合記録を静的確認。テストや DB 実行は行っていない。

## Findings

- 報告（未検証）: 【task-plan-repository.ts】旧 readLatestForRequest は projectId と requestId を受け、revisionNumber 降順、taskPlanId 昇順で最初の Plan を選び、マッピング後に Project・Request を再確認する（26d9455: src/control-server/persistence/task-plan-repository.ts:293、task-plan-repository-storage.ts:369）。製品側の直接呼出は、承認済み Plan の読取・見直し要求に共有される request-plan-control.ts:1936,1992,2034,2095、仕様競合の対象 Task 解決用の同:2484,2492、および見直し Port の specification-conflict-production-adapters.ts:264,268 の3箇所。承認済み Plan の経路は選別後に承認 Contract ID を照合し、見直し要求では Plan ID・version・revision も比較する（同:2003,2095–2113）。Rust の request_plan_read.rs:251–278 は同じ順序で選別し、承認 Contract が異なれば PlanConflict、Plan がなければ None を返す。利用元は GET（同:235–245）、Web 見直し（request_plan_revision.rs:108–121）、仕様変更時の見直し（request_specification_change.rs:114–126）、CLI 承認応答（request_cli_approval.rs:129–142）。既存旧試験 tests/unit/awop-09-21-c16-plan-route.test.ts:295–327 は Plan 不在200、読取失敗503、不正値の拒否を確認し、Rust crates/awop-control-plane/tests/browser_auth_http.rs:2057–2103 は Plan 不在と単一 Plan の GET を確認する。複数 revision、同順位、旧 Contract が最新の入力について両製品の実行結果を示す観測は未確認。旧 read は Project＋Plan ID で読み、任意の Request／Contract ID 不一致は null、readTask は Project＋Task ID で読む（task-plan-repository.ts:241–286、storage.ts:354–363,400–409）。Supervisor の汎用参照検証は readTask/readTaskPlan を受け取れる（supervisor-proposal-validation.ts:287–324）が、この固定版で当該 repository が製品接続される全経路と Rust 対応 SQL は確定できていない。単独 API や試験上の呼出を製品利用と同一視しないため、呼出配線の追加照合が必要。
- 報告（未検証）: 【specification-conflict-production-adapters.ts】旧 Resolver は選ばれた Plan の Task ID 集合、Project、review.mapVersionId、target.nodeKey を使い、該当 impact の異なる Task ID がちょうど1件ならその ID、0件または複数なら null を返す（26d9455: adapters.ts:335–361）。入力された決定が INDEPENDENT_CONFLICT で Task ID が得られなければ旧判断は MISSING_COMPARISON_BASIS の Project Admin escalation を選び（specification-conflict-decision.ts:572–581）、control は escalation Port を呼ぶ（conflict-gate-control.ts:242–246）。Rust は request_specification_intent_question.rs:97–98 から request_specification_conflict_gate.rs:23–43 を呼び、同じ最新 Plan の選別と impact の map/node 照合を SQL で行うが、0件・複数件、または唯一の Task が READY／WAITING 以外なら Stale を返す。旧単体試験 tests/unit/awop-09-21-c5-conflict-gate-control.test.ts:193–198,201–235 は対象1件と2件、および Task mapping 不在時の判断を確認する。既存照合 remaining-assertion-batches.tsv:18 はこの旧ケースに個別の Rust 機能比較リンクがないと記載する。実 DB 上で Plan 不在、impact 0件・2 Task、重複 impact、対象 Task の各状態を与えた際の両製品の受付結果と保存状態は未観測であり、旧 escalation の保存成功まで断定できない。別途、仕様変更の旧 Port は最新 Plan の Task 所属を検査し ID・version・revision を見直し要求へ渡す（adapters.ts:268–299）；Rust は current から同値を取得する（request_specification_change.rs:114–126,166–195）。Plan が競合処理中に更新される入力で、両側の最終結果を比較する観測も不足する。

## Follow-up

- 旧 read/readTask の製品配線と単独 API・試験のみの利用を固定版で追跡し、対応する Rust SQL と呼出元を特定する。
- 専用試験 DB で複数 Plan の選別、競合対象 0件・複数件・Task 状態、および Plan 更新競合を両版の製品入口から比較し、受付結果と保存状態を記録する。
