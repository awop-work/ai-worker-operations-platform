# migration-source-verdict-034 実行Summary

- Task: migration-source-verdict-034
- Worker: slot-1
- Attempt: 332436dc-4bd0-429a-88d4-528ec66530f4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:54:55.001Z

## 実行結果

固定 SHA のソースを比較し、15 ファイルすべてについて確認済みの責務と配布側の候補を記載した。計測用の3ファイルは配布 SHA に同一内容で残っている。API と Conflict の詳細な分岐・失敗時副作用は照合が完了していないため保留とする。実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- git cat-file -e 26d9455^{commit}; git cat-file -e 81a55d6^{commit}: 両固定 commit を確認。git は一時キャッシュを作成できない警告を出したが、読み取りは可能だった。
- git diff --stat 26d9455 81a55d6 -- scripts/load/authenticated-command-claim-measurement.ts scripts/load/authenticated-queue-route-contract.ts scripts/load/database-queue-dispatch-measurement.ts: 差分なし。
- git show / git grep at 26d9455 and 81a55d6: 対象ソースと一部呼出元を読み取り。テストや製品コードは実行していない。

## Findings

- 報告（未検証）: 1 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/load/authenticated-command-claim-measurement.ts:155 | 配布:scripts/load/authenticated-command-claim-measurement.ts:155、tests/load/database-fair-dispatch-measurement.test.ts:468 | loopback の認証付き command claim を1回計測し、応答上限・HTTP・通信失敗を分類する。配布 SHA に同一ソースが残り、負荷試験から呼ばれる。Rust 製品機能としての移植を示すものではない。
- 報告（未検証）: 2 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/load/authenticated-queue-route-contract.ts:1 | 配布:scripts/load/authenticated-queue-route-contract.ts:1、scripts/load/staging-database-measurement-process.ts:85 | claim・heartbeat の回数、並列度、時間とサイズの計測制約を定義する。同一ソースが残り、計測処理が参照する。
- 報告（未検証）: 3 | 旧試験・ライブラリ限定 | 旧:control-plane/scripts/load/database-queue-dispatch-measurement.ts:32 | 配布:scripts/load/database-queue-dispatch-measurement.ts:32、tests/load/database-fair-dispatch-measurement.test.ts:440 | 最大8件の dispatchNext を計測し EMPTY で打ち切る試験補助。同一ソースが残り、負荷試験から呼ばれる。
- 報告（未検証）: 4 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:173 | 配布:crates/awop-control-plane/src/browser_roles.rs:187、crates/awop-control-plane/src/http.rs:177 | 旧版は認証、Project Admin 認可、ロール一覧の検証とエラー応答を担う。配布版も認証、管理権限、active membership の一覧を処理するが、旧シリアライズの異常データ分岐と認可失効時の応答を全件照合する証拠が必要。
- 報告（未検証）: 5 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/roles/assignments/route.ts:1 | 配布:crates/awop-control-plane/src/browser_roles.rs:127、crates/awop-control-plane/src/http.rs:177 | 旧ファイルは GET の公開入口。配布版も該当 GET を登録して Browser router に接続する。処理本体の分岐は4で保留。
- 報告（未検証）: 6 | 保留 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:39 | 配布:crates/awop-control-plane/src/browser_assignment.rs:101、crates/awop-control-plane/src/browser_assignment_change.rs:306 | 旧版は GET と CSRF 検証付き POST、認証・認可、version と assignee の検証、失敗コード変換を担う。配布版に読取と変更の実装があるが、変更時の receipt・競合・認可失効の副作用を DB mutation まで照合する必要がある。
- 報告（未検証）: 7 | 対応確認 | 旧:control-plane/src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route.ts:1 | 配布:crates/awop-control-plane/src/browser_assignment.rs:18、crates/awop-control-plane/src/http.rs:165 | 旧ファイルは GET・POST の公開入口。配布版も両操作を Browser router に登録する。処理本体の分岐は6で保留。
- 報告（未検証）: 8 | 保留 | 旧:control-plane/src/app/api/runner/v1/commands/claim/route.ts:33 | 配布:crates/awop-control-plane/src/runner_task_command_claim.rs:319、crates/awop-control-plane/src/runner_session.rs:229 | 旧版は入力検証、Bearer 認証、claim 呼出しと stale・unavailable 等の応答変換を行う。配布版は通常の Runner router に接続されるが、認証失敗、stale session、claim 途中の DB 副作用の同等性は追加照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:control-plane/src/app/api/runner/v1/conversation/claim/route.ts:25 | 配布:crates/awop-control-plane/src/runner_conversation_claim.rs:299、crates/awop-control-plane/src/runner_session.rs:217 | 旧版は入力と Bearer を検証し、runner・session・restore generation の一致後に claim する。配布側に認証・command 選択と router 接続があるが、各不一致と transport 不在時の応答・副作用の照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:control-plane/src/app/api/runner/v1/tasks/claim/route-implementation.ts:39 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:431、crates/awop-control-plane/src/runner_session.rs:231 | 旧版は CLI task request の検証、Runner 認証と session・generation の確認後に claim する。配布版は受取処理を通常の router に接続するが、拒否分岐と transaction 内の状態変更を旧実装と個別に照合する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:control-plane/src/app/api/runner/v1/tasks/claim/route.ts:8 | 配布:crates/awop-control-plane/src/runner_session.rs:231、crates/awop-control-plane/src/runner_task_receipt.rs:431 | 旧版は依存を組み立て、claim port 不在なら 503 を返す。配布版は handler を登録するが、依存不在に相当する起動・応答分岐の確認が必要。
- 報告（未検証）: 12 | 保留 | 旧:control-plane/src/control-server/conflict/conflict-decision-application.ts:1066 | 配布:crates/awop-control-plane/src/receipt_conflict_snapshot.rs:316、crates/awop-control-plane/src/runner_task_receipt.rs:23 | 旧版は transaction に束縛した decision と snapshot、reservation を再検証し、WAITING_RESUME の provenance も検査する。配布版に current clearance 検査はあるが、旧 receipt provenance と resume の全分岐・失敗時副作用について呼出元を含む照合が必要。
- 報告（未検証）: 13 | 保留 | 旧:control-plane/src/control-server/conflict/conflict-decision.ts:17 | 配布:crates/awop-control-plane/src/receipt_conflict_snapshot.rs:271、crates/awop-control-plane/src/browser_dashboard_conflict.rs:89 | 旧版は5種の decision と snapshot・hash・各フィールドの検証を定義する。配布側に NO_CONFLICT の保存と他結果の読取があるが、旧全結果の生成・検証・永続化、および旧データの取扱いの証拠が必要。
- 報告（未検証）: 14 | 保留 | 旧:control-plane/src/control-server/conflict/conflict-eligibility-contract.ts:141 | 配布:crates/awop-control-plane/src/receipt_conflict_snapshot.rs:316、crates/awop-control-plane/src/runner_task_receipt.rs:181 | 旧版は transaction-bound application result を要求し、dependency・turn 待ち、conflict・human decision の block、再評価を区別する。配布版の clearance と eligibility は確認したが、各理由と再評価分岐の対応を確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:control-plane/src/control-server/conflict/conflict-gate-control.ts:174 | 配布:crates/awop-control-plane/src/request_specification_intent_question.rs:38、crates/awop-control-plane/src/runner_conversation_delivery.rs:40 | 旧版は最新 review を読み、質問、再承認と task review、admin escalation、gate 保存を分岐し、必要 port 不在で失敗する。配布版には review 保存後の質問・仕様変更・独立 conflict の処理があるが、admin escalation と各失敗時の副作用・通常起動からの全経路の証拠が必要。

## Follow-up

- 4、6、8〜15の保留分岐について、旧実装の依存先から配布 Rust の transaction・mutation と通常起動の composition まで固定 SHA で追跡する。
- 特に Conflict の旧データ、WAITING_RESUME provenance、admin escalation と途中失敗時の副作用を個別に照合する。
