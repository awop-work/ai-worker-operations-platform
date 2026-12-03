# review-binding-claim-replay-dec03aj 実行Summary

- Task: review-binding-claim-replay-dec03aj
- Worker: slot-1
- Attempt: aba5210b-6f07-4739-bef1-4fa7a94b8114
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:07:32.861Z

## 実行結果

固定版を照合した。旧版は版付きの委譲取得後に外部委譲し、確定は版を条件にしない。Rust版の通常起動はローカルDBで直接ACCEPTEDにする構成で、旧版の取得・確定と一対一の操作ではない。同一版を読んだ2要求による取得と確定を独立した2接続で制御する既存試験は確認できなかった。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6; git grep / git show による対象範囲の読取り: 旧版は26d945574c212d03804845a25b5774eaf7e9a23f、Rust版は81a55d666c0e65ed38a42e63d2a3379bce7da1df。テストは実行せず、固定版のソースと既存試験を静的に確認した。

## Findings

- 報告（未検証）: 観測：要件 requirements/09-interface-and-artifacts.md:85-87 はRepository登録時の永続予約と、重複受付および不確定な委譲結果による自動再実行の防止を求める。旧26d9455の通常自動起動は src/control-server/analysis/automatic-initial-analysis.ts:69-98,163 から initial-analysis.ts:994-1007,1052-1070 の start → delegateOnce に入り、同ファイル:824-875 で claimDelegation と completeDelegation を呼ぶ。Runner結果受信時の別の確定入口は src/control-server/runner/initial-analysis-runner-transport.ts:625-660。
- 報告（未検証）: 観測：旧 src/control-server/persistence/analysis-binding-repository-snapshot.ts:221-261 の取得はACTIVEかつ未期限を確認し、WHEREにprojectId、analysisBindingId、ACTIVE、読取時のdelegation stateとversionを含め、IN_FLIGHTにしてversionを1増やす。PENDINGならCLAIMEDと新version、IN_FLIGHTなら再びversionを増やしてIN_FLIGHT、ACCEPTEDなら更新せずALREADY_ACCEPTEDを返す。repository-store.ts:342-355はSerializable競合P2034を最大3回試行する。
- 報告（未検証）: 観測：旧 snapshot.ts:272-306 の確定は既にACCEPTEDなら成功として返し、それ以外はIN_FLIGHTを要求する。更新WHEREはprojectId、analysisBindingId、statusがACTIVEまたはCLAIMED、stateがIN_FLIGHTであり、version条件もversion増加もない。repository-store.ts:373-387はSerializable競合を最大3回試行する。start側はIN_FLIGHTでも委譲を再送し、ALREADY_ACCEPTEDなら送信せず成功とする（initial-analysis.ts:839-875）。自動走査で不明な結果を再送しない条件は parity/initial-analysis-claim-and-notification.md:79 に記載されており、個別のdelegateOnce呼出しの再送挙動とは区別する必要がある。
- 報告（未検証）: 観測：Rust 81a55d6の自動起動は crates/awop-control-plane/src/main.rs:284 と automatic_analysis.rs:202-219,239-251,254-283。既存PENDING行はproject、binding ID、base commit、base map versionがNULL、state=PENDINGのWHEREでACCEPTEDにしversionを1増やす。新規行は最初からACCEPTEDで挿入する。Serializable処理内で既存行をFOR UPDATEし、外部dispatchは行わない。Runnerの取得候補は runner_initial_analysis_claim.rs:137-161 でACTIVE・ACCEPTED・未期限等を選ぶ。
- 報告（未検証）: 観測：Rustの明示起動は browser_baseline_analysis.rs:365-406 と browser_baseline_analysis_start.rs:99-110,131-171。行をFOR UPDATEし、snapshot照合後、PENDINGまたはIN_FLIGHTをprojectとbinding IDのWHEREでACCEPTEDにしversionを増やす。ACCEPTEDの再送は更新せずSTARTEDを返す。Runner結果による確定は runner_initial_analysis_messages.rs:123-141,151-192,246-302：一致する行をFOR UPDATEし、ACCEPTEDなら成功、IN_FLIGHTならprojectとbinding IDのWHEREでACCEPTEDにするがversionは増やさない。いずれも旧取得時のversion比較はSQL更新条件にない。
- 報告（未検証）: 試験の範囲：旧 tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:289-339 は同一Prisma fixtureを使う2 repositoryから並行claimし、CLAIMEDとIN_FLIGHT、その後の逐次completeとALREADY_ACCEPTEDを確認する。:500-563 は更新後に片方を止め、別接続でretryとinvalidateの競合を試す。一方、同じversionの読取りを2接続で固定してclaim同士またはcomplete同士を競合させる試験ではない。Rust testsでは browser_auth_http.rs:5585-5602 に結果受信の逐次確認はあるが、対応する取得・確定を同一版に対して独立2接続で競合させる既存試験は対象範囲の検索では見つからなかった。

## Follow-up

- 提案：旧版の同一version読取り後のclaim同士・complete同士と、Rustの通常起動／結果受信の対応場面を、独立した2接続と制御された同期点で検証する。仕様上の同等性は、この静的照合だけでは確定しない。
