# review-intake-validation-consumers-dec03p 実行Summary

- Task: review-intake-validation-consumers-dec03p
- Worker: slot-1
- Attempt: b3c9b7f3-4d7c-4222-8460-493bc2f8972c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T05:14:26.678Z

## 実行結果

固定旧版 26d9455 と Rust 版 81a55d6 の受付・草案保存の製品経路を既存 HTTP 照合に対応付けた。差し戻し後の旧命令を Rust が拒否する差は既存照合で確認済み。Supervisor 検証の全分岐については同じ製品入口での観測が不足しており、完全な互換性は判定できない。行番号は各固定版のもの。

## 変更Path

- なし

## 検証

- 固定コミットの git show / git grep と既存 parity 記録の閲覧: 読取専用で実施。新規テストや実装は実行していない。既存照合は専用 PostgreSQL と製品 HTTP を使用した記録であり、今回の再実行結果ではない。

## Findings

- 報告（未検証）: 受付と草案保存: 旧 src/control-server/request/request-production-composition.ts:694 が ingress を生成し、request-intake-result-ingress.ts:232–236 で送信時文脈と現状を照合する。:267–330 は回答の解決、CONTINUE、CLARIFYING を処理し、:332–477 は未回答の保留、既存草案一致、契約版作成、Supervisor 検証、承認待ちへの提出と savepoint を扱う。Rust は crates/awop-control-plane/src/runner_conversation_delivery.rs:325–345 から runner_conversation_decisions.rs:85–138、runner_conversation_contract_draft.rs:27–135 に進む。既存 tests/integration/request-intake-conversation.test.ts:193 の続行・質問・回答・草案・再送は双方 ACCEPTED 後 DUPLICATE、:936 の未回答草案保留も双方で旧期待値を満たす。:1095 の v3 impactAnalysis 欠落は双方 HTTP 200 ACCEPTED だが仕様状態を保存しない。:1484 の既発行 v1/v2、:1501 の大規模 Map 末尾参照も双方で保存できた。根拠: spec の docs/migrations/rust/2026-11-30-parity/request-intake-oracle-results.tsv と request-intake-oracles.md。確認済みの差は、承認待ち草案を依頼 PATCH で CLARIFYING に戻し DRAFT 行が残った後、旧版発行命令の CONTINUE・CLARIFYING・安全停止結果を Rust に配送する条件で、旧は 200 ACCEPTED / DUPLICATE、Rust は初回・再送とも 409 SESSION_STALE、受領記録なし。入口と再現条件は request-intake-draft-handover.md:3–20、Rust request_conversation_intake.rs:74、request_conversation_write.rs:166、runner_conversation_delivery.rs:325。未確認: 旧 tests/unit/request-intake-result-ingress.test.ts:332–343 の v3 null mapVersionId で片側だけ unavailableReason が欠ける入力が、旧発行命令を Rust に配送した場合にどう扱われるか。request-intake-delivery-handover.tsv の旧発行→Rust配送試験を再利用し、Rust の current_intake_answers と結果・受領行を観測する必要がある。
- 報告（未検証）: Supervisor 検証: 旧 supervisor-proposal-validation.ts:408–449 は入力を parse し、strict の TASK_PLAN graph を検査して参照を読み、validation-core.ts:1406–1425 の identity・契約範囲・サーバー参照検査に渡す。受付草案の実呼出は request-intake-result-ingress.ts:391–442 で、契約版と Evidence を同一 transaction から読む。Rust の同じ草案消費者は runner_conversation_contract_draft.rs:53–76、:146–168 で契約と active repository、CONFIRMED・現行 Map・世代・許可 repository を確認する。旧 tests/unit/request-intake-result-ingress.test.ts:133–168 は空 Evidence、契約版 reader 欠落・他 Project・許可外・欠落 Evidence、:171–210 は現行 Map と状態・世代等の変更を検査する。既存 HTTP 照合では v3 の不正 Map 参照等が双方 409、草案の禁止範囲と許可範囲の一致・親子・混在は双方保存なし、兄弟・無関係は双方保存後に計画をキュー登録した（request-intake-oracle-results.tsv、plan-forbidden-paths-from-draft.tsv）。共有 validator の別の製品呼出は requester-runner-supervisor-result-ingress.ts:280–288 と task-workflow-production-continuation.ts:311–335 の REPLAN であり、Rust 側の REPLAN 消費入口は runner_workflow_explore_continuation.rs:289–290、runner_workflow_replan.rs:31–106。plan-reads-and-explore-followups.md は探索後の提案や保存後読取の HTTP 照合を記録するが、受付草案と validator の全参照分岐を網羅した証拠ではない。未確認: 上記旧 unit の契約版 reader 欠落・他 Project と、Evidence の task 所有・世代不一致を、実際に到達可能な受付配送条件として両版でどの応答、application notice、草案・契約版・受領行に結び付けるか。旧 unit fixture と request-intake-conversation.test.ts:1055 の配送 fixture を再利用し、Rust delivery → decisions → contract_draft の同一入口で比較する必要がある。旧の直接 validator 用の人工 snapshot が製品経路で作れるかも別途確認が必要。

## Follow-up

- 未確認条件を埋めるには、既存のローカル HTTP 照合 fixture と専用テスト DB を用いた追加観測が必要。調査専任・実行禁止の今回の契約では実施していない。
