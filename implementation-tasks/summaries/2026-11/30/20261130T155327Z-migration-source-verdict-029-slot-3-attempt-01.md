# migration-source-verdict-029 実行Summary

- Task: migration-source-verdict-029
- Worker: slot-3
- Attempt: a1e5689e-d9a9-4f87-8641-16f5ac17dab0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:53:27.064Z

## 実行結果

固定コミットの存在と一部の対応候補を確認したが、15ファイルの全責務、失敗時の副作用、通常起動までの呼出経路を照合しきれていないため、移植の有無は確定できない。リポジトリへの変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両固定コミットを確認。git は一時キャッシュを作成できない警告を出したが、コミットの解決と読み取りは成功した。
- 指定15ファイルおよび対応候補について固定コミットを git show / git grep で調査: 部分的に実施。大量出力の一部が切り詰められ、全分岐と呼出元の照合は未完了。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/request-repository-input.ts:89 | 配布:crates/awop-control-plane/src/request_contract.rs:74、crates/awop-control-plane/src/request_conversation_write.rs:565 | 旧は作成・読取・遷移・会話入力を検証し、不正なプロパティも拒否する。配布側の各入口について範囲、バージョン、メッセージ検証と拒否時の挙動を個別に照合する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/request-repository-mapping.ts:63 | 配布:crates/awop-control-plane/src/browser_requests.rs:137 | 旧はRequestと会話レコードの変換およびmutation条件を組み立てる。配布側の永続行検証、日時と状態の変換、更新条件が同等か、各呼出元とともに確認する必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/request-repository.ts:359 | 配布:crates/awop-control-plane/src/browser_requests.rs:210、crates/awop-control-plane/src/requests.rs:21、crates/awop-control-plane/src/request_conversation_write.rs:288 | 旧はRequest作成・読取・限定一覧・遷移・取下げ・会話操作を提供する。配布側の各DB mutation、競合時の処理、質問数による遷移制約と通常起動の接続を照合する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/task-contract-approval/store.ts:161 | 配布:crates/awop-control-plane/src/request_approval.rs:137、crates/awop-control-plane/src/browser_requests.rs:455 | 旧は承認と承認済み版の読取を提供し、認可・stale・状態競合などを区別する。配布の承認トランザクション、CLI決定、失敗時の副作用と呼出元を確認する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/task-contract-repository-input.ts:248 | 配布:crates/awop-control-plane/src/request_contract.rs:74、crates/awop-control-plane/src/request_contract.rs:117 | 旧はContract作成・読取の入力を準備する。配布の各入力検証と旧版の許容値・スコープ制約を照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/persistence/task-contract-repository-mapping.ts:130 | 配布:crates/awop-control-plane/src/browser_requests.rs:336、crates/awop-control-plane/src/request_contract.rs:133 | 旧はJSON変換と永続Contractのレコード化を行う。配布で旧データを読む際の各フィールド、無効データの失敗処理とdigestの互換性を確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/task-contract-repository.ts:372 | 配布:crates/awop-control-plane/src/request_contract_version_write.rs:21、crates/awop-control-plane/src/browser_requests.rs:336 | 旧はContractの作成・読取とトランザクション接続を提供する。配布の書込・読取と旧永続データの扱い、競合時のロールバックを照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/task-contract-version/store.ts:155 | 配布:crates/awop-control-plane/src/request_contract_version_write.rs:21、crates/awop-control-plane/src/request_contract_reapproval.rs:123 | 旧はimmutable版の追加、最新pending・rootの読取と更新・削除の拒否を提供する。配布の版番号競合、digest、読取条件、直接更新・削除を防ぐ境界を確認する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/task-decision-answer/contract.ts:15 | 配布:crates/awop-control-plane/src/runner_task_decision.rs:116、crates/awop-control-plane/src/runner_task_decision.rs:171 | 旧は回答状態、Runner binding・generationなどの記録と拒否理由を型として定義する。配布の各拒否理由、重複・競合・再開結果と通知保存側を照合する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/task-impact-workflow-contract.ts:213 | 配布:crates/awop-control-plane/src/runner_workflow_impact_invalidation.rs、crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs、crates/awop-control-plane/src/request_impact_snapshot.rs | 旧は検証結果のbind、snapshot・remote evidence読取、invalidate、baselineの契約を定義する。配布の各操作と失効時の永続副作用、呼出元を確認する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/request/conversation-reply-recovery.ts:27 | 配布:crates/awop-control-plane/src/request_conversation_write.rs:426、crates/awop-control-plane/src/request_conversation_write.rs:565 | 両版に保存済み返信の復旧経路がある。旧はlegacy message ID、重複・不一致、失敗済みreceiptや曖昧な回答をUNCONFIRMEDにする。配布のreply_state内部でこれらと旧データを扱うか、routeからの通常起動接続を確認する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/request/reapproval-contract.ts:203 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:107 | 旧はContract差分の分類とWAITING情報・イベントの生成と解析を行う。配布にも再承認対象フィールドの比較があるが、比較対象、イベント内容と解析時の検証の一致を確認する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/request/reapproval-default-ports.ts:47 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:160、crates/awop-control-plane/src/request_contract_reapproval.rs:177 | 旧は対象Task読取、WAITINGイベント、監査と状態更新の既定portを提供し、インメモリ実装も含む。配布のイベント・監査・状態更新の全内容と、インメモリ実装の旧呼出用途を確認する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/request/reapproval-errors.ts:16 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:47 | 旧は入力、scope、不要、利用不可、stale、状態・イベント競合等のエラーを分ける。配布のエラー変換と呼出側の応答・ロールバックを照合し、統合された分類が外部挙動に影響するか確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/request/reapproval-input.ts:281 | 配布:crates/awop-control-plane/src/request_contract_reapproval.rs:72、crates/awop-control-plane/src/request_contract_reapproval.rs:181 | 旧はscope、generation、Contractの別名、対象Taskの重複・件数を検証し、再承認不要を拒否する。配布の各入口と入力形式を確認し、別名や対象Taskの扱いが利用可能な契約に対応するか判断する必要がある。

## Follow-up

- 各固定版の残る実装と呼出元を読み、15項目それぞれについて分岐、DB副作用、旧データ、通常起動への接続を照合する。
