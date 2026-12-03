# review-store-ordinary-ports-dec03t 実行Summary

- Task: review-store-ordinary-ports-dec03t
- Worker: slot-1
- Attempt: 30aa38dd-6bbd-4587-b1ec-9e8b7615b367
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T06:50:19.150Z

## 実行結果

固定版の実行コードを8操作に対応付けた。既存の比較記録は通常の保存・再承認・表示の一部を裏付けるが、readRoot、update、deleteの旧ライブラリAPI廃止と、Rust通常入口の並行実行結果は確認できず、受入条件の全行を満たしていない。

## 変更Path

- なし

## 検証

- git show / git grep による固定版の読取: Control Plane の 26d9455 と 81a55d6 を確認。テストは実行していない。Spec の比較記録は指定パスのローカル資料として参照した。

## Findings

- 報告（未検証）: 1. create：旧 store.ts:798 は append の別名で、同:692–743 がRoot・Version・リポジトリ関連を保存する。Rust runner_conversation_contract_draft.rs:98–110,259–308 は草案保存後にRootを取得または作成して版を追加し、request_contract_version_write.rs:21–49 が保存する。既存観測は approved-contract-handover.md:7 の両版での草案返答・承認・claim成功。旧 create の任意引数全体がRustの独立APIで利用できることまでは示さない。
- 報告（未検証）: 2. append：旧 store.ts:575–594,692–703,775–784 はProject行をロックして次の版番号を決める。Rust runner_conversation_contract_draft.rs:268–293 は既存Rootを FOR UPDATE し、最大版番号から追加する。旧DBテスト tests/integration/awop-03-05-d0-contract-version-store.test.ts:423–447 は並行2件に版2・3を期待するが、この調査で実行結果を確認したわけではない。Rust通常入口の同時実行の実測は未確認。Rootが未存在の場合はこのRoot行ロック自体には対象行がなく、両版が同じ直列化を保証するとソースだけからは結論できない。
- 報告（未検証）: 3. appendReapproval：旧 store.ts:786–796 はRoot ID必須のうえ append を呼ぶ。Rust request_contract_reapproval.rs:65–68,84–93,114–143 はProjectと依頼を保護し、承認済み版のRootに次版を追加する。contract-reapproval-audit.md:5,14 の既存DB比較では6条件すべてで両版が版2を保存した。旧の汎用ストア操作とRustの承認済み依頼に限定されたサービス入口は同一の入力契約ではない。
- 報告（未検証）: 4. read：旧 store.ts:799–809 はProjectとVersion IDで読む。Rust browser_requests.rs:330–369,386–419 は依頼・依頼者を伴う選択と関連リポジトリ、digest検証を行う。request-contract-reads.tsv:3 は旧保存の草案1版の詳細表示が両版で200・版1だった記録であり、任意IDによる旧ストア単独読取の同等性は証明しない。approved-contract-handover.md:7–16 は repositoryAssessments を含むRunner向け応答の既知の不一致も記録する。
- 報告（未検証）: 5. readLatestPending：旧 store.ts:811–826 はRootまたはRequestから最新1版を選び、承認済みなら古い未承認版に戻らずnullを返す。Rust browser_requests.rs:309–325,343–385 はDraft選択で最新版を選び、承認済みならNoneを返す。request-contract-reads.tsv:6–7 は承認待ち1版の詳細が両版で200・版1だった観測で、承認済み最新版と古い未承認版の組合せの両版実測は示していない。
- 報告（未検証）: 6. readRoot：旧 store.ts:616–621,830–833 はProjectとRoot IDでRoot単独を取得する。Rust browser_requests.rs:348–369 はRequestからVersionと結合してRoot情報を取得し、runner_conversation_contract_draft.rs:268–285 は書込み時にRootを取得または作成する。Root単独読取の対応する既存観測、または旧API廃止の証拠は指定範囲で確認できなかった。
- 報告（未検証）: 7. update：旧 store.ts:835 は常に immutable エラーを返す。Rust request_contract_version_write.rs:21–49 の版書込みはINSERTであり、旧 update と同形の入口や同じエラーを示す証拠は確認できなかった。旧 tests/unit/awop-03-05-d0-contract-version-store.test.ts:155 はupdate拒否をアサートするが、テスト定義であり今回の実測ではない。
- 報告（未検証）: 8. delete：旧 store.ts:836 は常に immutable エラーを返す。Rust request_contract_version_write.rs:21–49 の版書込みはINSERTであり、旧 delete と同形の入口の廃止や同じ拒否の証拠は確認できなかった。旧 tests/integration/awop-03-05-d0-contract-version-store.test.ts:352–362 はupdate・delete拒否をアサートし、同:320 はDB条件でskipされ得る。今回実行していないため成功として扱えない。

## Follow-up

- readRoot、update、deleteについて、固定Rust版の旧ライブラリAPI廃止を示す資料または対応する実測を提示する。
- Rust通常入口の同時実行について、既存Rootと未作成Rootを分けた実DB観測を確認する。
