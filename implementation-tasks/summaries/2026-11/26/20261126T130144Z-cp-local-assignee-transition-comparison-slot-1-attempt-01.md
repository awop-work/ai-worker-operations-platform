# cp-local-assignee-transition-comparison 実行Summary

- Task: cp-local-assignee-transition-comparison
- Worker: slot-1
- Attempt: f4182ccd-73ea-4137-b06d-0b247977e634
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T13:01:44.153Z

## 実行結果

担当変更の現行 Rust 実装と既存 TypeScript 実装を比較した。未開始受領を保持する別ユーザーから操作本人へ担当を変更する経路、および本人が既存担当者である経路に具体的な差がある。通常の他者への変更・未割当への変更では、受領解除と最新 Queue Entry の復帰処理に共通する構造を確認した。

## 変更Path

- なし

## 検証

- ローカルのソース、要件、既存テストの読み取り: 完了。読み取り専用の依頼のためテストや実装は実行していない。DB 上の再現結果は未確認。

## Findings

- 報告（未検証）: 【確認した差】未開始受領を保持する旧担当者から操作本人への変更: TypeScript は RECEIVED を判定して旧受領を解除し、本人の受領を同一 Transaction で試みる。Rust は本人指定を直接 receive_web_task に送るため、Task が IN_PROGRESS の時点で TASK_NOT_RECEIVABLE として拒否する。前提は現在世代の ACTIVE Claim、HELD Lease・Reservation、STARTING/version 0 Execution、未送信 PENDING START、最新 DEQUEUED Queue Entry が揃い、操作本人が旧担当者とは別の有効 Member であること。本人の Runner と通常の受領条件も満たした上で両実装を比較する回帰試験を提案する。旧受領の無効化、新受領、Queue・Task version・Audit の原子性と、受領条件不成立時の全ロールバックを確認する。根拠: src/control-server/persistence/task-assignee-repository.ts:267、src/control-server/persistence/task-assignee-repository.ts:288、crates/awop-control-plane/src/browser_assignment_change.rs:297、crates/awop-control-plane/src/browser_task_receipt.rs:115、requirements/06-task-assignment.md:33、requirements/06-task-assignment.md:37。
- 報告（未検証）: 【確認した差】本人が既に担当し、未開始受領を保持している場合、TypeScript は同一担当者の保存を成功・無変更として返す。一方 Rust は該当操作の Web 自己受領 replay が存在しなければ IN_PROGRESS を理由に受領拒否する。CLI など別経路で受領した場合を含め、同じ expectedVersion と本人を指定し、HTTP 応答・受領・Audit が変わらないか比較する試験を提案する。どちらの応答が正式要件に適合するかは、提示された要件だけでは確定しない。根拠: src/control-server/persistence/task-assignee-repository.ts:268、src/control-server/persistence/task-assignee-repository.ts:280、crates/awop-control-plane/src/browser_task_receipt.rs:84、crates/awop-control-plane/src/browser_task_receipt.rs:115。
- 報告（未検証）: 【確認した共通点】他者または null への変更では、両実装が現在世代の Claim・Lease・Execution と最新 Queue Entry、未送信 START、実行証跡および Workflow stage を確認する。受領解除では Command・Execution を無効化し、Claim・Lease・Reservation を解除して、最新の DEQUEUED Entry 自体を QUEUED に戻し、sequence を維持する。Rust は更新件数も検査する。いずれも担当変更と履歴・Audit を Transaction 内で行う。世代不一致で解除しない点も両者の判定条件にある。根拠: src/control-server/persistence/task-assignee-repository.ts:48、src/control-server/persistence/task-assignee-repository.ts:154、crates/awop-control-plane/src/browser_assignment.rs:105、crates/awop-control-plane/src/browser_assignment_change.rs:51。
- 報告（未検証）: 【競合と監査】両実装は Task と Command のロック、および Serializable Transaction を用い、送信済み Command の受領解除を拒否する構造を持つ。担当変更監査には before・after・旧 version の digest、receiptReleased、復元世代が含まれる。実際の dispatch との競合、監査失敗時のロールバック、および認証失効との競合が Rust で成立するかは、この調査では実行検証していない。根拠: src/control-server/persistence/task-assignee-repository.ts:142、src/control-server/persistence/task-assignee-repository.ts:227、crates/awop-control-plane/src/browser_assignment_change.rs:144、crates/awop-control-plane/src/browser_assignment_change.rs:237、crates/awop-control-plane/src/browser_assignment_change.rs:276。
- 報告（未検証）: 【既存テスト】TypeScript の tests/task-assignment/manual-assignment.test.ts:111 は未開始受領の解除、元 Queue sequence、履歴と Audit を検査し、同ファイル:184 は dispatch 競合、:206 は監査失敗時のロールバックを検査する。これらは DB 条件によって skip される。Rust の crates/awop-control-plane/tests/browser_auth_http.rs:506 は GET の未受領・未開始受領・送信済み表示を検査し、crates/awop-control-plane/src/browser_assignment_change.rs:323 は入力形式を検査する。今回確認した範囲では、Rust の担当変更 POST による受領解除・監査失敗・dispatch 競合を直接検証する対応テストは確認できなかった。
- 報告（未検証）: 【未確認】複数の過去 Queue Entry や復元世代を持つデータで、最新 Entry が元の受領 Entry と異なる状態が正規操作から到達可能かは確認していない。両実装とも最新 Entry を選ぶため、この条件だけを根拠に実装差や修正必要性は主張できない。正式 Ticket・ADR は指定されておらず、要件との照合は提供された requirements/06-task-assignment.md の該当箇所に限る。

## Follow-up

- なし
