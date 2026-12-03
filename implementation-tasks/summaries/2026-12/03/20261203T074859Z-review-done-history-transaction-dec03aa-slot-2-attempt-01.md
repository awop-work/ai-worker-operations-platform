# review-done-history-transaction-dec03aa 実行Summary

- Task: review-done-history-transaction-dec03aa
- Worker: slot-2
- Attempt: f02c9d27-537d-4b18-a1bc-1f071cc27b36
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T07:48:59.779Z

## 実行結果

固定版の通常確認POSTを静的に比較した。版増加と表示状態履歴の件数は通常成功経路で一致する一方、WAITING実行のDONE履歴の実行IDと、監査digestの入力文字列の順序に差がある。競合再試行は旧リポジトリ内で最大3回と確認したが、Rustの呼出し元全体やdigest関数の実装は指定読取範囲外のため最終挙動は未確認。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の指定対象ファイルを行番号付きで閲覧: 静的比較を実施。テストやDB操作は実行していない。

## Findings

- 報告（未検証）: 観察：旧26d9455では確認事実の保存で版を+1し、WAITING→REVIEWと、完了条件を満たすREVIEW→DONEの各遷移でさらに+1する。したがって初期版vからWAITING→REVIEWはv+2、WAITING→DONEはv+3、REVIEW→DONEはv+2、REVIEWのままならv+1。Rust 81a55d6も同じ式で一括UPDATEする。根拠：src/control-server/task-assignment/implementation-done-fact-repository.ts:695,727,744、src/control-server/task-assignment/task-state-repository.ts:1122、crates/awop-control-plane/src/browser_integration_confirm.rs:302。
- 報告（未検証）: 観察：旧版は表示状態が変化した場合にtask_state_historyを追加し、internalStageが変化した場合のみtask_process_historyを追加する。確認経路は元のinternalStageを両遷移に渡すためprocess履歴は追加しない。RustもWAITING→REVIEWとREVIEW→DONEの該当行だけをtask_state_historyへINSERTし、process履歴は書かない。旧単体テストもWAITING→REVIEWで状態1・process 0、DONEでWAITING起点2／REVIEW起点1・process 0を検証する。根拠：旧implementation-done-fact-repository.ts:729,779、旧task-state-repository.ts:1161、旧tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:398,436、Rust browser_integration_confirm.rs:320。
- 報告（未検証）: 観察：旧WAITING→REVIEWの履歴execution_idはnull。旧REVIEW→DONEはSTARTING/RUNNINGなら実行ID、WAITING/SUCCEEDEDならnull。RustのWAITING→REVIEWもnullだが、DONEはSUCCEEDED以外に実行IDを入れるため、実行がWAITINGの成功経路では旧null、Rustは実行IDとなる。旧状態遷移は別途STARTING/RUNNINGの現在実行を読み、渡したIDとの一致を検証するため、WAITING起点で実行がSTARTING/RUNNINGならnull指定のREVIEW遷移は競合する。根拠：旧implementation-done-fact-repository.ts:727,773、旧task-state-repository.ts:325,924、旧task-state-transition.ts:303、Rust browser_integration_confirm.rs:320。
- 報告（未検証）: 観察：両版とも成功時にUSER／TASKのSTATE_CHANGE・ACCEPTED監査を1件保存し、監査行には選択した実行IDを入れる。digest対象の8項目とsafe metadataの項目は対応する。ただし旧版はキーをソートしたJSONをSHA-256化し、RustはprojectIdから始まる固定順のJSON文字列をcompute_payload_digestへ渡す。入力順は異なるため、digestの同一性は同関数の正規化仕様を確認するか実測するまで断定できない。根拠：旧implementation-done-fact-repository.ts:414,512,799、Rust browser_integration_confirm.rs:348。
- 報告（未検証）: 観察：旧版の事実保存はSerializable transactionを最大3回、実際に外側へ伝播したPrisma P2034の場合だけ再試行する。版競合は再試行対象でない。監査ストア自体はP2034とP2010/meta.code=40001を識別するが、確認経路の監査appendは例外を独自の永続化エラーに置き換えるため、その経路の監査書込み中の競合がそのまま外側の再試行条件になるとは言えない。根拠：旧implementation-done-fact-repository.ts:201,401,801,836,867、旧src/control-server/persistence/audit-event-store.ts:107,121。
- 報告（未検証）: 観察：RustのPOSTハンドラはtransactionを1回開始し、project行をFOR UPDATE、task行もFOR UPDATEした上で更新・履歴・監査を同一transactionに保存し、応答検証後にcommitする。ハンドラ内に再試行ループはない。db.rsのproject lock自体も再試行を実装していない。ハンドラ外の再試行、SQLエラーのHTTP変換、transaction開始関数の詳細は指定読取範囲からは確定できない。根拠：Rust browser_integration_confirm.rs:53,74,96,120,311,338,362、crates/awop-control-plane/src/db.rs:138。
- 報告（未検証）: 読取のみの経路：旧production compositionのstate readerはexecutionやevidenceを読み、実行IDなどを返す。実際の保存は別のfact writerからrepository.persistへ渡される。Rustのcurrent_executionやverified_snapshotもSELECTであり、履歴保存ではない。根拠：旧src/control-server/workflow/integration-confirmation-production-composition.ts:362,429,520、Rust browser_integration_confirm.rs:154,197。
- 報告（未検証）: 比較資料docs/migrations/rust/2026-11-30-parity/integration-artifact-requirements.mdは、専用DB比較でWAITING版4からDONE版7、状態履歴2件・監査1件が両版で一致したと報告している。この記述は件数の実測であり、履歴の実行IDやdigestの一致を示すものではない。

## Follow-up

- digestの一致を確定するには、固定版のcompute_payload_digest実装と同一入力の保存済みdigestを確認する。
- Rustの競合時の最終応答とハンドラ外の再試行有無を確定するには、transaction開始関数、エラー変換および呼出し側を読取範囲に追加する。
