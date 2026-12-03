# audit-revert-fields-dec03b 実行Summary

- Task: audit-revert-fields-dec03b
- Worker: slot-1
- Attempt: fd1893af-f7b8-4d54-af70-1279b4408008
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T16:32:40.993Z

## 実行結果

指定範囲の固定版を照合した。TSには確認証拠の保存・再読込・比較があり、Rustの指定ファイルには統合済み取消が成功した場合のPENDING Binding作成と一部の再読込比較がある。ただしRustの確認保存処理、他の結果別経路、正式要件は指定範囲の証拠だけでは判定できない。

## 変更Path

- なし

## 検証

- git show 26d9455:<指定TSファイル>、git show 81a55d6:crates/awop-control-plane/src/runner_remote_cancel_revert.rs: 固定版の内容を読み取り照合した。テストは実行していない。
- cancel-revert-http.tsv の読み取り: 既存の記録を確認した。今回HTTP実測の再実行はしていない。

## Findings

- 報告（未検証）: 【観測・TS contract】26d9455 の src/control-server/workflow/finalizer/cancel-revert-evidence-contract.ts:115 は元のBinding識別情報と、確認後のsnapshot ID、evidence ID・digest、content identifier、両commit SHA、base branch、method、confirmedAt、doneConditionsRecheckedを定義する。型上、確認後の9項目はnullableであり、常に必須という意味ではない。
- 報告（未検証）: 【観測・TS入力】同版の src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts:935 は各項目を解析し、990–996行ではsnapshot IDとevidence IDの片方だけを拒否し、POST_REVERT_READYには両IDと再検査済みを要求する。このparser単独では他の確認後7項目をREADYの条件にしていない。
- 報告（未検証）: 【観測・TSテスト】同版の tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:297, 464, 484, 507 は、不足・不一致の確認、異なる元Binding、確認の再送、9項目各欠落と再検査falseを検査する。507行のテストが示す全項目必須性はdurable Bindingの認可判定についてであり、parser単独の条件とは区別が必要。対象テストはインメモリ中心で、今回の調査はDBやHTTPでの実行成功を示さない。
- 報告（未検証）: 【観測・TS永続化】同版の src/control-server/persistence/cancel-revert-binding-repository.ts:1125–1163 は作成時の既存候補を照合し、同一なら元情報を再検証する。1195–1263行では確認証拠を検証後、projectとbinding IDでFOR UPDATE再読込し、元識別情報と任意のexpectedVersionを比較する。初回は9項目と再検査済みを保存して再読込・検証し、既存証拠と一致する再送は既存値を返し、不一致は拒否する。750–830行は元snapshot、repository、evidence等の存在・状態・識別情報も再検証する。
- 報告（未検証）: 【観測・Rust】81a55d6 の crates/awop-control-plane/src/runner_remote_cancel_revert.rs:21–52 は、INTEGRATED target、期待版のactive snapshot、confirmed evidence、結果のREVERT_INTEGRATED、CREATE_REVERT_REQUEST、RESULT_RECEIVED・SUCCEEDED・同一sequenceをJOIN条件で要求し、失敗時はConflictとなる。65–86行は元情報をPENDINGでINSERTし、競合時を含め元情報を再読込する。一方、再読込WHEREには生成したbinding ID、revert request ID、pull request numberが含まれない。TSの同一性比較との完全な同等性はこの箇所からは成立しないが、他の制約や経路による保証は未確認。
- 報告（未検証）: 【観測・Rustの範囲】同Rustファイルにはpost-Revertの9項目の保存、READY判定、確認再送時の比較はない。ただしこのファイルはprepareに限られるため、製品全体で欠落しているとは判定できない。また失敗・不明・古い結果の各分岐先は、このファイルでは成功条件に合わずConflictとなるところまでしか確認できない。
- 報告（未検証）: 【既存実測】specの docs/migrations/rust/2026-11-30-parity/cancel-revert-http.tsv:2–13, 62–73 は、全TS・全Rustとも標準では保存前503/PENDING、保存後204/POST_REVERT_READY版1、同じ確認の再送も204で版1と記録する。予約版増加・予約解放も同じ結果。基準commit相違は両者503/PENDINGだが、サーバー確認証拠数はTSで1、Rustで0と異なる。74–81行には相違修正後の204と再送204も記録される。これは表に載る条件と観測列の結果であり、全記録項目の値・不一致拒否・全結果経路の同等性を実測した証拠ではない。
- 報告（未検証）: 【未確定】引用対象の正式要件・ADR・Ticketの具体的な箇所は契約に指定されておらず、指定read scopeにも含まれていない。TSの認可・証拠照合本体、Rustの確認保存と結果分岐の呼出元、対応するRustテストも範囲外であり、受入条件にある全結果別の到達経路と移植完了の最終判定はできない。

## Follow-up

- 正式要件・ADR・Ticketの該当パスと、TSの判定本体、Rustの呼出元・確認保存処理・関連テストを読み取り範囲に追加し、結果別経路と各記録項目の拒否・再送条件を照合する。
