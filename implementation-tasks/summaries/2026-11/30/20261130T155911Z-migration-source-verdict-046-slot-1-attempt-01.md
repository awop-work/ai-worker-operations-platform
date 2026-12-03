# migration-source-verdict-046 実行Summary

- Task: migration-source-verdict-046
- Worker: slot-1
- Attempt: 802b3b7c-c96b-44a8-a4d4-9ecd50f63957
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:59:11.790Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを読み取り専用で比較した。15ファイルすべてについて入口と候補実装を調べ、Cancel Review の作成・判断処理が配布 Rust の通常実装に見当たらないことを確認した。各経路の全分岐と失敗時の副作用の照合は完了していないため、対応を断定できない項目は保留とした。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両方の固定 commit を確認した。
- git show / git grep / git diff --stat: 指定 commit のソースと呼出元を調査した。テスト実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 1 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/load/authenticated-remote-cancel-contract.ts:1 | 配布:scripts/load/authenticated-remote-cancel-contract.ts:1、tests/load/database-remote-cancel-result-measurement.test.ts:914 | claim・result・重複送信の回数、並列数、時間制限を定義する負荷測定用契約。配布版に同一ファイルが残り、commit 間の差分はない。
- 報告（未検証）: 2 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/load/authenticated-remote-cancel-measurement.ts:101 | 配布:scripts/load/authenticated-remote-cancel-measurement.ts:101、tests/load/database-remote-cancel-result-measurement.test.ts:727 | loopback と資格情報の検証、応答サイズと時間を制限した claim・非終端 result の測定を提供する試験用ライブラリ。配布版に同一ファイルが残り、commit 間の差分はない。
- 報告（未検証）: 3 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:181 | 配布:crates/awop-control-plane/src/browser_finalizer_read.rs:33、crates/awop-control-plane/src/browser_finalizer_start.rs:284 | 旧版は認可付き GET、CSRF 検査付き POST、expectedVersion と commandInput の両契約、失敗時の safe stop を提供する。Rust に GET・POST と legacy 分岐はあり HTTP router に接続されるが、legacy の各操作・失敗時副作用の一致には両実装の各分岐と永続化の照合が必要。
- 報告（未検証）: 4 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route.ts:1 | 配布:crates/awop-control-plane/src/browser_finalizer_read.rs:25、crates/awop-control-plane/src/http.rs:171 | 旧ファイルの責務は dynamic 指定と GET・POST の公開。Rust では同じパスの GET・POST を router に登録する。処理内容の判定は番号3に記載。
- 報告（未検証）: 5 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:307 | 配布:crates/awop-control-plane/src/browser_integration_confirmation.rs:101、crates/awop-control-plane/src/browser_integration_confirm.rs:223 | 旧版は閲覧、手動確認要求、証拠付き確認、CSRF・権限・version 検査を行う。Rust の GET・POST と確認処理は通常 router に接続されるが、旧 GET の operation 不在時 dashboard fallback と手動要求・エラー分岐の同等性には詳細照合が必要。
- 報告（未検証）: 6 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route.ts:1 | 配布:crates/awop-control-plane/src/browser_integration_confirmation.rs:101、crates/awop-control-plane/src/http.rs:169 | 旧ファイルの責務は dynamic 指定と GET・POST の公開。Rust は同じパスの両メソッドを router に登録する。処理内容の判定は番号5に記載。
- 報告（未検証）: 7 | 保留 | 旧:control-plane/src/app/api/runner/v1/finalizer/claim/route.ts:34 | 配布:crates/awop-control-plane/src/runner_finalizer_queue.rs:271、crates/awop-control-plane/src/runner_session.rs:200 | 旧版は bearer 認証、runner・session・restore generation の照合、project scope 認可を経て queue claim する。Rust の claim と通常 router への登録を確認したが、認可失効・期限切れ claim・エラー変換の全分岐は詳細照合が必要。
- 報告（未検証）: 8 | 保留 | 旧:control-plane/src/app/api/runner/v1/finalizer/delivery/route.ts:34 | 配布:crates/awop-control-plane/src/runner_finalizer_queue.rs:366、crates/awop-control-plane/src/runner_session.rs:201 | Rust に delivery と保存済み結果の照合・queue 更新があり通常 router に接続される。旧版の認証、scope、重複・古い結果および失敗時の副作用との完全一致は両経路の詳細照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:control-plane/src/app/api/runner/v1/finalizer/route.ts:168 | 配布:crates/awop-control-plane/src/runner_finalizer_automatic.rs:191、crates/awop-control-plane/src/runner_session.rs:199 | 旧版は Runner の automatic finalizer request と stage 入力を受け付ける。Rust は automatic handler、stage・commit の検証と apply を持ち通常 router に登録するが、各 stage と失敗時に queue や task を変更する条件の一致には詳細照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:control-plane/src/app/api/runner/v1/remote-cancel/claim/route.ts:17 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:235、crates/awop-control-plane/src/runner_session.rs:221 | 旧版は入力解析・bearer 認証後に claim、失敗時503を返す。Rust に解析・認証・claim 保存があり通常 router に接続されるが、期限・認可失効・claim 候補選択の全条件は旧 transport と repository の照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:control-plane/src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts:18 | 配布:crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:81、crates/awop-control-plane/src/runner_session.rs:232 | 旧版は認証後に post-revert confirmation を受け、invalid を400、成功を204、その他を503とする。Rust は session・credential を検証し証拠と binding を更新するが、旧 transport と source 再検証の失敗分岐および副作用の同等性は未照合。
- 報告（未検証）: 12 | 保留 | 旧:control-plane/src/app/api/runner/v1/remote-cancel/results/route.ts:21 | 配布:crates/awop-control-plane/src/runner_remote_cancel_result.rs:279、crates/awop-control-plane/src/runner_session.rs:222 | 旧版は result を解析・認証し、stale を409、その他 repository 失敗を503とする。Rust は認可・重複 digest 検査後に状態と証拠を保存し、delete 成功時に terminal を適用する。revert 成功では結果を先に commit し別 transaction で terminal を適用するため、後者の失敗後の recovery を旧版と突き合わせる必要がある。
- 報告（未検証）: 13 | 保留 | 旧:control-plane/src/control-server/persistence/cancel-revert-binding-repository.ts:484 | 配布:crates/awop-control-plane/src/runner_remote_cancel_revert.rs:16、crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:174 | 旧版は source と保存済み post evidence の再検証、binding の読取・重複検出・記録を提供する。Rust は result 処理から binding を作成し post-revert evidence を更新するが、旧データの読取・全 source identity・stale 分岐の一致には各 SQL 条件と呼出元の詳細照合が必要。
- 報告（未検証）: 14 | 一部欠落 | 旧:control-plane/src/control-server/persistence/cancel-review-repository.ts:416 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:126、crates/awop-control-plane/src/project_deletion.rs:439、crates/awop-control-plane/src/cancel.rs:39 | 旧 finalize は REVIEW 時に reservation を保持して OPEN review を作成し、通常終了時には reservation 解放・CANCELED 遷移・履歴を transaction 内で行う。旧 decide は権限・version を検証し、remote handoff 作成または keep-changes の workflow 再開を行う。配布 crates の cancel_reviews 検索では実行コードは claim の既存 review 読取と project 削除対象の指定のみで、作成・判断の通常実装は見当たらない。既存 review を fixture で挿入するテストは存在するため、claim の存在だけでは旧フローの成立を示せない。
- 報告（未検証）: 15 | 保留 | 旧:control-plane/src/control-server/persistence/cancel-terminal-application-repository.ts:251 | 配布:crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:76、crates/awop-control-plane/src/runner_remote_cancel_result.rs:344 | 旧版は terminal application の入力正規化、operation・application ID 読取、重複一致判定と作成を提供する。Rust は source 証拠を照合し既存 application を再利用、または task・reservation・履歴・audit と application を更新して通知する。旧 record の全フィールド、両 terminal kind の重複・競合時の一致条件には詳細照合が必要。

## Follow-up

- 保留項目について、旧 transport・repository と Rust の transaction、エラー応答、既存データの各分岐を固定 commit 上で照合する。特に番号12の result commit 後の失敗と recovery、番号13・15の既存 record の照合条件を確認する。
