# port-old-contract-store-pair 実行Summary

- Task: port-old-contract-store-pair
- Worker: slot-1
- Attempt: 3965cf9c-916b-4ca7-8c39-f195effa5d9e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:47:50.712Z

## 実行結果

旧版 26d9455 と Rust 版 81a55d6 を読み取り専用で照合した。通常の契約版保存・後続版読取には対応処理と既存比較結果がある一方、旧の単独 repository create/read と同一の入口・挙動は移植済みと判定できない。変更ファイルはない。

## 変更Path

- なし

## 検証

- 旧・Rust 比較版のソース、旧試験、既存 parity 観測の静的照合: 実施。指定に従い試験、DB、ネットワークは使用していない。以下のソース行は各比較 commit の行番号。

## Findings

- 報告（未検証）: 旧公開関数は input 側の isSafeOpaqueIdentifier、prepareCreateInput、prepareReadInput と mapping 側の cloneDate、toJsonValue、toTaskContractRecord。加えて mapping は REPOSITORY_SELECT、EVIDENCE_SELECT、REQUEST_SELECT、CONTRACT_VERSION_SELECT を公開する。用途は source-symbol-uses.tsv:2006–2015 に列挙され、直接の旧試験参照はない。旧 repository の create/read がこれらを使い、同 repository の直接利用は tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:469 と tests/unit/task-contract-repository-boundaries.test.ts:40、tests/unit/awop-03-05-d0-contract-version-store.test.ts:130 で確認できる。旧通常製品からこの単独 factory への直接呼出しは確認できず、通常の契約版処理と同一視しない。
- 報告（未検証）: 入力・保存は部分対応。旧 integration 試験の awop-03-04-task-contract-scope-evidence.test.ts:463,530,561,591 は作成・読戻し、依頼者不一致、別 Project の Repository・Evidence を検査する。Rust は request_contract.rs:74,82,138 で識別子と契約を検査し、request_contract_reapproval.rs:181,228 で Project・参照を検査、request_contract_version_write.rs:21 で版と Repository を保存する。ただし再承認側は ACTIVE Repository と同世代 CONFIRMED Evidence も要求するため、旧単独 repository と同条件とは断定できない。
- 報告（未検証）: 保存変換には具体的な差がある。旧 task-contract-repository-input.ts:248 と task-contract-repository.ts:317,338 は JSON 化した契約を保存し、呼出側の contentDigest と scopeDigest を保持し、scopeDigest 省略時は contentDigest を使う。旧 DB 試験 awop-03-04-task-contract-scope-evidence.test.ts:480,493 は呼出側の値を確認する。Rust request_contract.rs:133,190,194 と request_contract_version_write.rs:37 は内容と Repository ごとの scope から digest を生成する。旧単独 repository の任意 digest を伴う保存・読取と等価とは言えない。
- 報告（未検証）: 後続版の通常読取は観測範囲で対応。旧 awop-03-05-d0-contract-version-store.test.ts:319,423 と同 unit 試験:153–156 は不変版、最新版、digest 不一致を扱う。Rust browser_requests.rs:336,348,386,396 は版選択、Repository 復元、契約再検証と digest 照合を行う。既存 project-request-lifecycle.md の比較では、旧保存処理で作った第1〜第3版について閲覧80組が一致し、第2版承認後に未承認の第3版を追加しても公開されたのは第2版だった。承認17回ずつも比較項目が一致した。
- 報告（未検証）: 読取の境界には未確認が残る。旧 task-contract-repository.ts:235–270 は単独 read 時に Request の依頼者と Evidence の Project 所属を再確認する。Rust browser_requests.rs:375–419 は依頼者、契約、digest、Repository を確認するが、この読取箇所で Evidence の存在を再照会していない。旧単独 repository で任意 digest を保存した行や、保存後に参照が不整合になった行を Rust が同じ結果で読むことは、通常版の既存観測からは判定できない。standalone-capabilities.md:29 も単独 create/read の同等入口を未確認としている。

## Follow-up

- なし
