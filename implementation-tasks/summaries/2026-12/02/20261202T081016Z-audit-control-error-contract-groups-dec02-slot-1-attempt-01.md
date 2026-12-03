# audit-control-error-contract-groups-dec02 実行Summary

- Task: audit-control-error-contract-groups-dec02
- Worker: slot-1
- Attempt: cd556f9e-515c-421b-8fb7-b0b8bb5b7f6c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T08:10:16.478Z

## 実行結果

旧Control Plane 26d9455の9契約と、配布Rust 81a55d6について既存のソース別索引・比較記録を照合した。各契約に配布側の関連処理は索引されているが、例外コードごとの旧呼出元から外部応答、Rust入口までの対応は完了していない。特に内部例外の差を、そのまま利用者に見える差とは判定できない。既存実測の差を下記に分けて記載したが、正式要件との照合による修正要否は未確定。ファイル変更、ビルド、新規実測、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6; git show 26d9455:<対象契約>; git grep <認識関数> 26d9455 -- src: 両固定コミットの存在と旧契約・一部の認識呼出元を読み取り確認。対象契約の一部にはエラー以外の型・定数・ポートも含まれる。gitは読み取り専用環境で一時キャッシュを作れない警告を出したが、対象の読み取りは成功した。
- 既存資料 source-behavior-index.tsv、workflow-result-shapes.md、workflow-verification.tsv、workflow-result-replay-state.tsv、request-intake-draft-handover.md、task-plan-revision.tsv、cancel-recovery.md、cancel-revert-http.tsv を参照: ソース別対応と既存実測を確認。表中の旧TS・Rustの結果は記録済みの測定であり、今回の再実行結果ではない。
- ソース別対応: command-outbox-repository-contract.ts: 旧契約は入力・Project scope・識別衝突・保存障害・不変条件のエラーを発行し、発行済みオブジェクトをWeakSetで認識。通常のRepository／deliveryとclaim処理で利用。Rust対応先は crates/awop-control-plane/src/claim_reservation.rs:317。既存 workflow-result-replay-state.tsv では実装結果初回・同一再送の結果と後続命令は各1件だが、元命令の確認日時は旧版のみ保存。他の命令種別・読取は未照合。
- ソース別対応: command-result-repository-contract.ts: 旧契約はResult保存の入力・scope・識別衝突・認可・監査等のエラーとRepositoryポートを定義。command-result-repository-support.ts:107で発行済み例外を保持。Rust関連先は crates/awop-control-plane/src/runner_task_stop_results.rs:331。workflow-result-shapes.md の後続命令IDまたは操作ID衝突4条件は旧内部のTASK_TRANSPORT_INGRESS_REJECTEDとRust HTTP 503 TASK_TRANSPORT_UNAVAILABLEで、保存状態は測定項目上ともに不変。旧HTTPステータスはこの比較では未測定。
- ソース別対応: command-replay-contract.ts: 旧契約はCommand／Resultの識別、session、restore generation、stale、重複、順序、認可などのコードと再送用の型を定義。command-replay-repository.ts:153等が発行済み例外を認識。Rust関連先は crates/awop-control-plane/src/runner_task_workflow_replay.rs:29。workflow-result-replay-state.tsv の同一結果・ID／本文／連番変更等の比較がある。保存済み結果があり元命令が未配信に戻った場合と、別Claimの試行番号が大きい場合は旧版受理、Rust 409。通常運用での発生頻度は未確認。
- ソース別対応: contract-draft-contract.ts: 旧契約は草案状態、入力・scope・版競合・重複・stale・保存障害のエラーと型を定義。旧 contract-draft-repository.ts の草案読取・保存が製品会話経路に接続され、Rust関連先は crates/awop-control-plane/src/runner_conversation_contract_draft.rs:249。request-intake-draft-handover.md にWeb／CLIと旧発行命令の切替比較があり、差し戻し後の旧命令の結果は旧200 ACCEPTED／再送DUPLICATE、Rustは初回・再送とも409 SESSION_STALE。草案本文と照合値の不整合条件では旧503、Rustは命令を保存した。各内部例外コード自体の網羅比較ではない。
- ソース別対応: request-plan-errors.ts: 旧コードは10種の失敗コードを定義し、Errorのcauseが専用Symbolかつmessageが既知コードの場合にだけ認識する。旧 requests/route-implementation.ts:158、plan/route-implementation.ts:150、runner/v1/conversation/route-support.ts:26で判定。Rust関連先は crates/awop-control-plane/src/request_plan_revision.rs:214。task-plan-revision.tsv に通常版番号の両版200と小数点・指数表記の旧200／Rust 400のHTTP比較があるが、この数値入力差を内部例外認識の差と断定できない。
- ソース別対応: cancel-terminal-transaction-contract.ts: 旧契約は終端取消しの入力・未検出・未準備・状態／版／識別競合・保存失敗を定義し、発行元をWeakSetで識別、retryableも保持。旧 remote-cancel/results入口に対応し、Rust関連先は crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:220。cancel-recovery.md と cancel-revert-http.tsv に通常配送・再送・予約条件のHTTP／DB比較がある。個々の旧エラーとRust応答の網羅的な対応は未確認。
- ソース別対応: explore-result-acceptance-contract.ts: 旧契約はExplore受付の例外と取引・投影型を定義し、explore-result-acceptance.ts:510等で発行済み例外を保持。Rust関連先は crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:10。workflow-verification.tsv の旧結合試験行473・508では両版ともExplore結果204、旧元命令はACKNOWLEDGED、RustはSENT。例外ごとの応答を比較した表ではない。
- ソース別対応: validation-result-acceptance-contract.ts: 旧契約はValidationの入力・Command／Result不一致・stale・重複・保存失敗を定義し、発行済み例外をWeakSetで識別。validation-result-acceptance.ts:622以降とtask-transport.ts:2760以降で認識・変換。Rust関連先は crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:293 と runner_task_workflow_replay.rs:254。workflow-verification.tsv の行287では不一致Validationを旧HTTP・Rustとも409で拒否。workflow-result-shapes.md は両版で受理した175入力の保存用状態一致も記録する。各例外の外部応答やロールバック時点の全条件は未照合。
- ソース別対応: cancel-revert-evidence-contract.ts: 旧契約は元証拠の必須・stale・不一致、直接Revert禁止、事後証拠・完了条件などを定義し、WeakMapで発行エラーのcode／fieldを認識。cancel-revert-evidence.ts:420は認識結果をreadinessの理由に変換。Rust関連先は crates/awop-control-plane/src/runner_remote_cancel_revert.rs:6 と runner_remote_cancel_post_revert.rs:174。cancel-revert-http.tsv では事後Snapshot未作成は両版503、保存後と再送は両版204。基準commit不一致は両版503だが旧版のみ確認証拠を1件保存した。個々の理由コードの完全な対応は未確認。

## Findings

- 報告（未検証）: 既存実測で配布版の挙動差が確認されている。特に差し戻し後の旧草案命令の結果をRustが409で拒否し、結果を保存しない条件は request-intake-draft-handover.md に記録されている。互換性上の修正候補だが、今回、正式要件・受入条件による修正要否は確定していない。
- 報告（未検証）: workflow-result-replay-state.tsv には、後続命令の識別衝突時の旧内部拒否コードとRust HTTP 503の差、元命令状態または別Claimの試行番号による再送受理差が記録されている。旧HTTP応答や実運用での発生条件は未確認のため、利用者向け応答の同等性違反とは確定できない。
- 報告（未検証）: cancel-recovery.md では、成功結果が残り全予約が先に解放された状態から、旧配送完了処理は取消しを完了する一方、Rust自動復旧は対象を選べない。通常の公開結果APIでは同じ状態から完了でき、実運用で当該状態が発生したかは未確認。

## Follow-up

- 各エラー発行・認識箇所から旧製品入口の変換とRustの同一入口まで、コード別に追跡し、既存HTTP比較の有無と未測定条件を明示する。
- 既存実測の差について、対象の正式要件・ADR・Ticketと照合し、互換性上の修正対象かを判定する。
- Validation／Exploreの失敗時ロールバック、セッション交代後の再接続、取消し終端とRevertの個別エラー応答を、必要に応じて同じ初期状態で比較する。
