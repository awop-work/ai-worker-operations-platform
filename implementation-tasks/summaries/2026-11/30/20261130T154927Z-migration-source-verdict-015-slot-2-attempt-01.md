# migration-source-verdict-015 実行Summary

- Task: migration-source-verdict-015
- Worker: slot-2
- Attempt: 1730893c-53b8-49b2-bed6-897727a35afa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:49:27.465Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを読み取り専用で比較した。15ファイルすべてについて確認できた責務と対応候補を記載したが、失敗時の副作用、旧データ、全分岐の照合は完了していないため、確証のない項目は保留とした。

## 変更Path

- なし

## 検証

- git cat-file、git ls-tree、git show、git grep（対象: 26d9455、81a55d6）: 両commitを確認し、指定範囲のソースを静的に調査。テストや製品の実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/app/api/runner/v1/messages/route.ts:34 | 配布:crates/awop-control-plane/src/runner_task_liveness.rs:105、crates/awop-control-plane/src/runner_session.rs:230 | 旧版は入力検証、Bearer認証、受理処理と400・401・409・503への変換を行う。配布版も検証・認証して主要kindを処理するが、対象外kindは501となり、旧版のstale専用409を含む全分岐と受理時の副作用の比較が未完了。旧transportのkind別処理と配布側persistの全分岐の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/app/api/runner/v1/register/route.ts:18 | 配布:crates/awop-control-plane/src/runner_registration.rs:223、crates/awop-control-plane/src/runner_session.rs:223 | 旧版は登録成功、拒否401、再認証要求409、例外503を返す。配布版に登録handlerと再認証要求コードがあり通常routerに接続されるが、JSON解析失敗を含む各応答と登録時のDB副作用の完全な照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/runner/v1/unregister/route-implementation.ts:9 | 配布:crates/awop-control-plane/src/runner_unregister.rs:66 | 両版にOrigin・Bearer・入力検証、自己失効、no-store応答がある。配布側は世代確認と失効をtransaction内で実行するが、旧removalの失効済み再試行、失敗時の関連レコードへの副作用との完全な照合が必要。
- 報告（未検証）: 4 | 対応確認 | 旧:src/app/api/runner/v1/unregister/route.ts:6 | 配布:crates/awop-control-plane/src/runner_session.rs:213、crates/awop-control-plane/src/http.rs:187 | 旧版は依存を組み立て自己失効handlerを呼び、組立失敗時はno-store付き503を返す。配布版は自己失効handlerをRunner routerに登録し、通常routerに組み込む。handler内部の完全な等価性は3の保留に含む。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/confirmation-code/confirmation-code-lifecycle.ts:358、src/auth/invite-production-composition.ts:116 | 配布:crates/awop-control-plane/src/invite_issue.rs:192、crates/awop-control-plane/src/invite_accept.rs:116、crates/awop-control-plane/src/main.rs:209 | 旧版の発行・再発行・検証は本番招待処理に接続される。配布側にもコード発行、失効、検証時の試行回数・状態更新と鍵の接続がある。世代上限、期限、鍵欠落や競合時の監査・transactionの副作用は未照合であり、両実装の全分岐比較が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/demo/demo-project-creation.ts:12、scripts/demo/create-demo-project.ts:82 | 配布:scripts/demo/create-demo-project.ts:82、package.json:31、crates/awop-control-plane/src/browser_project_create.rs | 旧版は指定owner・restore generation・名前でDEMO Projectをrepository経由で作成し、専用scriptから呼ばれる。配布commitにも同じTypeScriptの専用scriptとnpm入口が残るが、配布Rust成果物にそのscriptが含まれるか、Rust側にDEMO作成経路があるかは未確認。配布構成と作成SQLの照合が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/health.ts:19、src/control-server/health.ts:32 | 配布:crates/awop-control-plane/src/http.rs:63 | 通常healthはOrigin検証後にcontrol-serverの正常報告を返す対応がある。旧admission診断は設定済み項目とproductionValuesFinalized=falseを返すが、配布healthで確認できたのはadmission heldヘッダーであり、診断の別の呼出先や必要性は未確認。配布側の診断公開経路の探索が必要。
- 報告（未検証）: 8 | 旧試験・ライブラリ限定 | 旧:src/control-server/observability/operational-alerts.ts:162、src/control-server/observability/operational-alerts.ts:257 | 配布:crates/awop-control-plane/src、scriptsの探索 | 旧版は承認済み閾値の検証とサンプル・累積値のalert判定を提供する。識別子の呼出先検索ではunit test以外の利用を確認できず、旧通常起動に接続された機能とは確認できない。Rustでの同等実装の有無を断定する判定ではない。
- 報告（未検証）: 9 | 旧試験・ライブラリ限定 | 旧:src/control-server/observability/operational-counter-aggregation.ts:144、src/control-server/observability/operational-counter-aggregation.ts:171 | 配布:crates/awop-control-plane/src、scriptsの探索 | 旧版は安全なseriesごとのcounter増分を累積し、累積値を検証する。識別子の呼出先検索ではunit test以外の利用を確認できず、旧通常起動への接続は確認できない。
- 報告（未検証）: 10 | 旧試験・ライブラリ限定 | 旧:src/control-server/observability/operational-metrics.ts:93、scripts/load/synthetic-load.ts:320 | 配布:crates/awop-control-plane/src、scriptsの探索 | 旧版はqueue・heartbeatの経過時間、retry・stale rejection、storage量を安全なサンプルとしてsinkに渡す。呼出先検索ではsynthetic load scriptとunit testを確認し、通常起動での利用は確認できない。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/persistence/approved-public-projection.ts:197、src/control-server/persistence/approved-public-projection.ts:312 | 配布:crates/awop-control-plane/src/browser_requests.rs:499、crates/awop-control-plane/src/browser_requests.rs:547 | 両版に承認済みRequestと承認versionの一覧、confirmed evidence、および公開済み・scan合格・未削除Artifactの絞り込みがある。旧版の不正行の除外とinvariant違反、配布版のSQLとエラー処理を全ケース照合していないため、異常な旧データを含めた同等性は保留。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/persistence/clarifying-question-repository.ts:108、src/control-server/persistence/clarifying-question-repository.ts:738 | 配布:crates/awop-control-plane/src/runner_conversation_decisions.rs:118、crates/awop-control-plane/src/request_conversation_read.rs:482、crates/awop-control-plane/src/runner_conversation_contract_draft.rs:184 | 旧版はSupervisor結果の一括保存、作成・読取・一覧・未解決件数・version付き解決を持つ。配布側にも質問の挿入、読取、解決処理が分散しているが、バッチ拒否時の無書込み、version競合、既存データの分岐の完全な照合が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/persistence/command-outbox/command-outbox-delivery.ts:200、src/control-server/persistence/command-outbox/command-outbox-delivery.ts:320 | 配布:crates/awop-control-plane/src/runner_task_command_claim.rs:90、crates/awop-control-plane/src/runner_task_command_claim.rs:218、crates/awop-control-plane/src/runner_task_stop_results.rs:331 | 旧版はsession・generationでPENDINGまたは再送可能なSENTをロックし、認可後SENTへ遷移し、結果を冪等にACKする。配布側にもロック・再送・認可・SENTとACK更新があるが、候補のrepository条件や安全laneの扱いが異なり、全command種別・失敗時の副作用の照合が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/command-outbox/command-outbox-repository-input.ts:127、src/control-server/persistence/command-outbox/command-outbox-repository-input.ts:406 | 配布:crates/awop-control-plane/src/runner_task_command_claim.rs:90、crates/awop-control-plane/src/claim_reservation.rs:317 | 旧版はscope、ID、世代、command種別、digest、JSON深さなどを検証してcreate・read・list入力を整形する。配布側は複数のSQL経路に分散しており、各生成元と外部入力の検証・拒否時の無書込みの対応を完了していない。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/command-outbox/command-outbox-repository-mapping.ts:113、src/control-server/persistence/command-outbox/command-outbox-repository-mapping.ts:227 | 配布:crates/awop-control-plane/src/runner_task_command_claim.rs:95、crates/awop-control-plane/src/restore.rs:125 | 旧版は永続行のscope・型・状態と時刻の整合性を検証し、immutable contentの一致、検索条件、restore時の失効を扱う。配布側には個別SQLとrestore失効があるが、不正な旧行、重複identity、JSON比較、状態別時刻の全検証と呼出元は未照合。

## Follow-up

- 保留項目について、旧側の各下位処理と配布側の呼出元からDB mutationまでを固定SHAで追跡し、異常データ・失敗時の副作用を照合する。
- DEMO作成について、81a55d6の配布パッケージ構成とRust側の作成経路を確認する。
