# port-assignment-reservation-calls-v3 実行Summary

- Task: port-assignment-reservation-calls-v3
- Worker: slot-2
- Attempt: ef59d376-6602-48d3-9268-e6802f7ecc9d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T02:26:59.954Z

## 実行結果

旧版 26d9455 と Rust 版 81a55d6 の6ファイルを機能単位で照合し、既存のDB比較で確認された差と一致を整理した。全関数・全利用者操作の個別対応と、契約版・再送の全条件の同一性は確認しきれていない。

## 変更Path

- なし

## 検証

- git show / git grep および既存 parity 資料の読み取り: 指定コミットと対象ソース、対応入口、既存比較を確認。新規テスト、DB接続、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【実測済み・受付と予約】旧 admission.ts:162,263,473,527 は資源集計、予約範囲の重複と親予約例外、待機中タスクの受領制限、容量判定を担い、claim-reservation-transaction.ts:450,532,539 から使われる。Rust は claim_reservation.rs:78,334 と receipt_waiting_admission.rs:121 を使う。既存 queue-admission-and-slots.md:19-27 は同一DB状態の集計・受領判定 6,292 条件で一致を記録するが、同時更新や実タスク作成は対象外。waiting-other-task-and-queue-tests.md:5-16 では回答待ち・承認待ち各93条件のうち計40条件で旧版のみ別タスクを受領できた。複数の承認・ブロッカー記録から担当者を探す方法の差が原因と記録されている。
- 報告（未検証）: 【実測済み・受付設定】queue-admission-and-slots.md:3-13 によれば、同一資源の別名併記48条件と上限の明示的 null 4条件は旧版が受理し Rust が拒否した。残る140設定条件は正規化結果または拒否が一致した。
- 報告（未検証）: 【ソース照合・契約版】旧 claim-reservation-contract-fence.ts:31,101,129,157 は Plan の承認契約、Request、同じ契約ルートで依頼者が承認した最新 Version を確認する。通常受領の transaction.ts:505 と再開の waiting-resume.ts:510 が呼ぶ。Rust claim_reservation.rs:230-258 に通常受領時の対応する JOIN と最新承認版の検査がある。正常系の検査目的は対応するが、例外変換・競合・再開時の全条件の等価性は未確定。
- 報告（未検証）: 【ソース照合・再送】旧 claim-reservation-replay.ts:89,111,136,277,301 は事前照会、保存済み結果との照合、結果復元、スナップショット保存を提供し、transaction.ts:418-484,678 が使用する。Rust runner_task_receipt.rs:153 と claim_reservation.rs:227,438-485 は既存 Outbox と Claim・Lease・Execution・予約の識別情報を照合し、結果を返すか ReplayConflict を返す。事前照会のタイミング、全フィールド、競合時の結果の同一性は未確定。
- 報告（未検証）: 【ソース照合・契約と入力】旧 claim-reservation-transaction-contract.ts:11-221 はエラー分類、受付拒否、受領・再開の入力と結果を定義する。旧 transaction-input.ts:103-478 は ID・数値・コマンドの検査、受領／再開入力の準備、JSON比較、予約パス包含・重複、適格性入力を扱う。Rust claim_reservation.rs:18,170-215 および assignment.rs:9,59,71 に対応するエラー・入力検査と範囲判定がある。個々の入力境界、エラーコードと呼出元ごとの結果は未照合で、名前やDB操作の一致だけから同等とは結論できない。
- 報告（未検証）: 【実測済み・再開】旧 claim-reservation-waiting-resume.ts:203 は cli-task-receipt-production.ts:1478 と queue/queue-repository.ts:1441 から呼ばれ、状態・Lease・Execution と開始コマンドを更新する。Rust runner_task_resume.rs:58 が対応する。resume-claim-and-waiting-events.md:5-24,41-45 の既存DB比較では、依存完了かつ Claim が WAITING の場合、旧版は再開するが Rust の候補SQLは拒否する。また再接続後の次の対応者が REQUESTER・PROJECT_ADMIN・SYSTEM の6条件は旧版が再開し Rust の分岐が拒否した。設定済み Runner の7条件は両版の製品関数と保存結果を比較し、別の待機理由6種の85条件では再開可否・拒否理由・保存結果が一致した。HTTPや実機Runnerは対象外。
- 報告（未検証）: 【既存比較の範囲】source-behavior-index.tsv:523-527,530 は6ファイルすべてを部分照合と分類する。旧DB操作と同じテーブル・操作のRust SQLが admission で10/10、replay で6/6、waiting-resume で24/24 存在することは記録されているが、SQLの存在は条件や保存結果の同一性を意味しない。

## Follow-up

- 受入条件の完了には、対象6ファイルの残る各関数について旧の実利用入口と Rust の呼出元・結果を個別に対応付け、特に再送・契約版・入力境界・予約競合・再開の未比較条件を既存資料で確認する必要がある。
- 要件・ADR・正式Ticketの対象箇所は今回特定できておらず、仕様への適合判定は未実施。既存比較の記録は再実行していない。
