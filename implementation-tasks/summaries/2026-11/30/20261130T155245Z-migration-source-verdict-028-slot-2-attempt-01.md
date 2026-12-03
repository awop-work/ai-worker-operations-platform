# migration-source-verdict-028 実行Summary

- Task: migration-source-verdict-028
- Worker: slot-2
- Attempt: e96f7e3a-d004-4b9b-8b62-83f3e1cfb36d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:52:45.283Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを部分的に比較した。15ファイルすべてについて対応候補を特定したが、各分岐、失敗時の副作用、通常起動からDB更新までの呼出経路を十分に照合できていないため、判定は保留とする。リポジトリへの変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git show 26d9455:<対象ファイル>; git grep -n <関連語> 81a55d6 -- crates/awop-control-plane/src: 固定版の旧ソースとRust側の対応候補を部分的に確認。一部の出力は長さ制限で切り詰められた。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/app/api/runner/v1/conversation/approval/route.ts:5 | 配布:crates/awop-control-plane/src/runner_session.rs:192 | 旧POSTは共通CLI intakeのapprovalへ委譲する。配布側にもapprovalルートがあるが、承認の入力、認可と失敗時のDB副作用の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/app/api/runner/v1/conversation/context/route.ts:5 | 配布:crates/awop-control-plane/src/runner_session.rs:186 | 旧POSTは共通CLI intakeのcontextへ委譲する。配布側のreadへのルートは確認したが、返却内容と認可失効時の分岐の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/runner/v1/conversation/delivery/route.ts:27 | 配布:crates/awop-control-plane/src/runner_conversation_delivery.rs:43 | 旧はdelivery検証、Bearer認証、runner/session/restore generation照合後に結果を渡す。配布側も検証後に認証付きtransactionで適用するが、不正結果や失敗時の副作用と呼出元の全経路の照合が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/app/api/runner/v1/conversation/route-support.ts:15 | 配布:crates/awop-control-plane/src/runner_conversation_context.rs:29 | 旧はBearer形式、256 KiB制限、入力解析、認証、エラーのHTTP変換を共通化する。配布側の上限とエラー変換は確認したが、全エラーコードと本文読込・認証順序の一致は未確認。
- 報告（未検証）: 5 | 保留 | 旧:src/app/api/runner/v1/conversation/send/route.ts:6 | 配布:crates/awop-control-plane/src/runner_session.rs:196 | 旧は本文制限と認証後、result=1でread、それ以外でsendを選ぶ。配布側のsend_or_readルートは確認したが、クエリ分岐と失敗時の永続化を確認する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/app/api/runner/v1/conversation/start/route.ts:5 | 配布:crates/awop-control-plane/src/runner_session.rs:188 | 旧POSTは共通CLI intakeのstartへ委譲する。配布側にstartルートがあるが、開始条件、競合と失敗時のDB副作用の比較が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/confirmation-code/confirmation-code-contract.ts:9 | 配布:crates/awop-control-plane/src/invite_issue.rs:192、crates/awop-control-plane/src/invite_accept.rs:116 | 旧はコード形式、10分TTL、試行・生成上限、状態とHMAC入力を定義し検証する。配布側に生成とDB検証処理があるが、正規化、digest互換、失敗時のattempt更新を個別に照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/command-outbox/command-outbox-contract.ts:3 | 配布:crates/awop-control-plane/src/runner_task_command_claim.rs:250 | 旧はoutbox状態、command種別、作成・取得・claim等の契約を定める。配布側にSENT更新があるが、全command種別と状態遷移、再送・失効の呼出経路の照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/command-outbox/command-outbox-repository-contract.ts:12 | 配布:crates/awop-control-plane/src/claim_reservation.rs:317 | 旧はrepositoryエラー、transaction、create・where・rowの契約を定義する。配布側にoutbox作成SQLがあるが、scope・identity競合とtransaction失敗時の意味の照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/command-outbox/command-replay-contract.ts:12 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs:29 | 旧はreplay identity、payload、session、generation、stale・duplicate・順序等の判定契約を定義する。配布側の各replay経路がこれらを満たすか、個別の条件と副作用の比較が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-repository-contract.ts:18 | 配布:crates/awop-control-plane/src/runner_task_stop_results.rs:331 | 旧はresult repositoryの入力・identity・認可・認可監査失敗等の契約を定義する。配布側に結果に伴うoutbox更新があるが、全result種別と監査失敗時のrollbackを確認する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/persistence/contract-draft/contract-draft-contract.ts:5 | 配布:crates/awop-control-plane/src/runner_conversation_contract_draft.rs:249 | 旧はDRAFT／RETURNED、候補保存、結果取込、submit・returnの契約と競合エラーを定義する。配布側のdraft作成だけでは全ライフサイクルの対応を判定できず、各呼出元と状態遷移の比較が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/persistence/contract-draft/contract-draft-repository.ts:474 | 配布:crates/awop-control-plane/src/runner_conversation_contract_draft.rs:235 | 旧repositoryは候補・結果入力を準備し、version・状態・重複を検査する。配布側に既存draft読取と作成があるが、submit・return、旧データ、競合時のrollbackを含む全操作の照合が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/project-dashboard-read-model-contract.ts:26 | 配布:crates/awop-control-plane/src/browser_dashboard.rs および browser_dashboard_*.rs | 旧はsummary、queue、conflict、waiting、runner、gate、map、evidence等の表示契約を定義する。配布側の各dashboard読取候補を特定したが、フィールド単位のprojectionと欠落時の挙動の比較が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/request-conversation-operation-repository.ts:1148 | 配布:crates/awop-control-plane/src/runner_conversation_delivery.rs:92、crates/awop-control-plane/src/runner_conversation_claim.rs:176 | 旧はcommand保存・claim、result予約、適用とAPPLIEDの同一transaction、release、重複・binding検査を提供する。配布側にdelivery transactionとclaim関連処理はあるが、期限切れ予約の回復、失敗時のFAILED化、旧データ互換と全呼出経路の照合が必要。

## Follow-up

- 各候補の関数本体と通常起動からの呼出元を固定SHAで追跡し、旧実装の全分岐、旧データ、失敗時のDB・監査副作用を照合する。
- 切り詰められた旧ソース出力をファイル単位・行範囲単位で再取得し、各番号の保留を具体的な判定に更新する。
