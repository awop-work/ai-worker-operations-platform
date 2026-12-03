# review-cas-consumer-paths-dec02 実行Summary

- Task: review-cas-consumer-paths-dec02
- Worker: slot-1
- Attempt: c6bbaad3-a0db-4b47-b0be-a1854c329566
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:25:20.935Z

## 実行結果

固定版の旧呼出先は製品実装5ファイル・10呼出しで、別に型のみを参照する1ファイルがある。Baseline、会員、Binding、Requester操作の対応更新を一部照合し、Provider権限のRust対応更新は特定できなかった。Requestの全遷移と試験証拠の照合が未完了のため部分結果とする。ファイル変更・試験実行はしていない。

## 変更Path

- なし

## 検証

- git grep -n 'updateWithExpectedVersion(' 26d9455 -- src/control-server/persistence: 旧版の実呼出しはbaseline-draft-repository-transaction.ts:188、membership-repository.ts:772,925、provider-permission-repository.ts:921,998,1048,1098、repository-runner-binding.ts:735,805、request-repository.ts:418。request-repository-mapping.ts:25は型参照のみ。ヘルパー自身の試験は対象外。
- 固定版のBaseline更新文を原典で照合: 旧src/control-server/persistence/baseline-draft-repository-transaction.ts:188-202はProject、Draft ID、期待状態、期待版で更新。Rust crates/awop-control-plane/src/baseline_draft_edit.rs:348-357もProject、Draft ID、期待版、必要状態を同じUPDATEに含め、version+1、0行はVersionConflict。原典照合のみ。
- 固定版の会員更新文を原典で照合: 旧membership-repository.ts:772-790,925および:551-582は役割変更・退会にProject、User、ACTIVE、期待版と+1を使用。Rust browser_member_removal.rs:197-203の退会UPDATEは同条件にleft_at IS NULLを加え、+1、0行はVersion。役割変更は同:370-382でACTIVE・left_at・期待版をFOR UPDATE後に検査し+1を算出するが、同:442-445のUPDATE自体はProjectとUserだけで、影響行数を検査しない。ロックによる実効性と異常時の結果は追加検証が必要。原典照合のみ。
- 固定版のRepository Runner Binding更新文を原典で照合: 旧repository-runner-binding.ts:735-769,805-833は再許可時に現在status、取消時にALLOWEDをProject・Repository・Runner・期待版とともに指定し、+1、0行はversion conflict。Rust browser_runner_bindings.rs:372-391は同じ識別子と期待版、取消時ALLOWED、+1、0行Conflict。再許可時はUPDATEに現在status条件がないという差がある。競合時の実効差は未検証。原典照合のみ。
- 固定版のRequest更新文を原典で照合: 旧request-repository.ts:418-449は状態遷移にProject、Request ID、読取時status、withdrawnAt null、期待版を指定し、0行をversion conflictとする。Rust request_mutations.rs:190-211のRequester操作はロック読取時にRequester・未撤回・未承認を検査し、UPDATEではProject、Request ID、期待版、未撤回を指定、+1、0行VersionConflict。旧UPDATEの読取時status条件はRustの同UPDATEにはない。ほかのRequest遷移の対応と実効差は未照合。原典照合のみ。
- git grep -n -i 'project_provider_permissions\|runner_provider_account_permissions' 81a55d6 -- crates/awop-control-plane/src: 旧provider-permission-repository.ts:921,998,1048,1098はProject側とRunner所有者側の再許可・取消に期待版、現在statusまたはALLOWED、+1を使い、拒否をconflictにする。Rust側の同名テーブル参照はproject_deletion.rs:472-473の削除対象一覧のみで、対応UPDATEは特定できなかった。既存database-operation-verdicts.tsv:10,16も対応保存処理を未特定としている。0行時の対応結果は不明。
- 既存TSVの対象行を確認: database-operation-verdicts.tsv:10,16はProviderの旧UPDATEに対応。case-oracles.tsv:114,125はRequest、同:2748はBindingの旧試験を個別照合対象として列挙するが、これらをRustとの試験済み証拠としては扱えない。今回の照合は原典のみで、試験は実行していない。

## Findings

- 報告（未検証）: 確認済みのSQL上、会員役割変更、Binding再許可、Requester操作では旧版と同じ状態・版条件が同じUPDATE文にすべて置かれていない。会員役割変更とRequester操作には先行する行ロック・検査があり、この差だけから不具合とは断定できない。
- 報告（未検証）: Provider権限の4更新に対応するRust UPDATEを指定範囲内で特定できず、版・状態条件、0行時の結果を比較できない。既存TSVも未特定と記録している。

## Follow-up

- Requestの残る承認・Runner等の遷移を旧呼出経路からRustの各UPDATEと0行時の結果まで照合する。
- 会員役割変更とBinding再許可のロック・競合時の実効結果、および対応する既存試験の実行証拠を確認する。
- Provider権限のRust対応実装の有無と、既存TSV以外の比較・試験証拠を確認する。
