# migration-source-verdict-032 実行Summary

- Task: migration-source-verdict-032
- Worker: slot-3
- Attempt: 25b18e69-57c0-49f4-bdb6-947dee1626f1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:54:11.324Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを部分的に確認した。15ファイルを列挙したが、旧側の全分岐と配布側の呼出元・失敗時の副作用の照合は完了していないため、全件を保留とする。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git cat-file -e 26d9455^{commit}; git cat-file -e 81a55d6^{commit}: 両固定コミットを確認。git は一時キャッシュを作成できない警告を出したが、参照とソース読取は可能だった。
- git show / git grep / git ls-tree: 指定コミットの対象ソースと配布 Rust の候補を部分的に確認。出力の一部は量のため省略され、完全な照合には至っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-contract.ts:11 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:51 | 旧は拒否コード、identity、サーバー snapshot、reservation と handoff の契約を定義する。配布の proposal 正規化は別の入力境界であり、各拒否・reservation・handoff の対応と呼出元の証拠が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration-input.ts:85 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:51 | 旧は nested proposal の別名を受け、snapshot 不在・project 不一致・必須サーバー状態欠落を拒否する。配布側は project や scope を検証するが、別名、snapshot の取得と freshness の全分岐の対応は未確認。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration-record.ts:7 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:51 | 旧は own property と record の読取補助を提供する。配布側の JSON object 検証は候補だが、欠損・明示値・不正なプロパティ読取の扱いを利用箇所とともに比較する証拠が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration-runtime.ts:184 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs、crates/awop-control-plane/src/runner_workflow_implementation.rs | 旧は gate、snapshot reader、reservation、handoff を組み立てる。配布候補は proposal の正規化と呼出しを確認したが、永続 reservation の構成と未設定時の拒否を示す実装・起動経路が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration-snapshot.ts:250 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:81 | 旧はサーバー snapshot から gate 入力を組み立て、version・restore generation の freshness を評価する。配布候補の contract scope 検証だけでは同等と判定できず、現在値の読取と stale 判定の呼出経路が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:156 | 配布:crates/awop-control-plane/src/runner_workflow_implementation.rs:231 | 旧は予約後に gate を評価し、gate 不在・例外・拒否時に予約を解放し、成功時に handoff または commit する。配布候補は proposal 正規化の呼出しであり、重複・競合・解放・handoff の副作用と通常起動からの経路の証拠が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:365 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs、crates/awop-control-plane/src/runner_workflow_implementation.rs | 旧の production composition と reconciliation を確認対象とした。配布側の通常起動からの接続、永続化と reconciliation の失敗時の書込み抑止を追跡する証拠が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/runner-transport/request-cli-conversation.ts:103 | 配布:crates/awop-control-plane/src/runner_conversation_context.rs:290 | 旧は start・context・approval の intake と会話処理を提供し、配布には start と approval の入口がある。binding・stale session・idempotency・各失敗時の副作用と呼出元の照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/runner-transport/request-conversation-transport.ts:303 | 配布:crates/awop-control-plane/src/runner_conversation_claim.rs、crates/awop-control-plane/src/runner_conversation_delivery.rs | 旧は command と result の保存、idempotency conflict、command に対する result の binding 検証を扱う。配布の claim・delivery における同一性、重複、失敗時の永続状態と呼出元を確認する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/task-contract/scope-inclusion.ts:1097 | 配布:crates/awop-control-plane/src/runner_workflow_explore_result.rs:95 | 旧は project・repository・plan・task・forbidden scope と goal 等の包含を評価する。配布候補は repository と path の親子包含を実装するが、残る各条件と利用経路の比較が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/workflow/blocker-contract.ts:427 | 配布:crates/awop-control-plane/src、blocker 関連語の探索 | 旧は blocker の生成と種別・解決モード等の契約を持つ。配布の対応する生成・検証・呼出元と失敗時の状態を特定する証拠が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/workflow/evaluator-input/evaluator-input-contract.ts:599 | 配布:crates/awop-control-plane/src、evaluator 関連語の探索 | 旧は evaluator input の contract・implementation result・validation result・trace・完全性を検証する。配布で入力を組み立て検証する関数と呼出元を特定し、各失敗分岐を照合する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts:350 | 配布:crates/awop-control-plane/src、evaluator と replan 関連語の探索 | 旧は evaluator result を分類し、現在の execution・contract と重複 result を確認して次の対応を決める。配布の分類、古い結果と重複時の処理および呼出元の証拠が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/workflow/evaluator-result/evaluator-result-contract.ts:469 | 配布:crates/awop-control-plane/src、evaluator 関連語の探索 | 旧は result の trace、評価、完全性、gate、privacy と失敗分類を検証する。配布側で同じ入力を受ける validator とその呼出元、各拒否分岐の確認が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-contract.ts:13 | 配布:crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:10 | 旧は acceptance のエラー、次の action、transaction と状態投影の契約を定義する。配布の Explore continuation は result 正規化を参照するが、acceptance の全 action、証拠競合、transaction 失敗と状態遷移の呼出経路を確認する必要がある。

## Follow-up

- 各保留項目について旧実装の全分岐を読み、配布 Rust の対応関数から通常起動までの呼出元と DB mutation・失敗時の副作用を固定コミットで追跡する。
