# review-audit-store-ports-dec02 実行Summary

- Task: review-audit-store-ports-dec02
- Worker: slot-2
- Attempt: 595c1f87-ed85-4089-9e8e-1ca7b178162d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T09:16:58.466Z

## 実行結果

固定版の監査読取り、共通追記Port、分類・文脈検査の入口と、Rust側の主な対応箇所を確認した。既存資料にない製品差を裏付けるまでには至っていない。追記呼出元ごとの実行経路、検査、保存効果の照合が残るため、移植漏れの有無は確定できない。

## 変更Path

- なし

## 検証

- 固定commit 26d9455、81a55d6 の git show / git grep と指定TSVの読取り: 両commitの存在を確認。ソースと既存結果を読み取りのみで調査した。新たなテストは実行していない。Gitは一時キャッシュを作成できない旨の警告を出したが、参照したコマンドの読取り結果は得られた。

## Findings

- なし

## Follow-up

- 【観察・既存試験で確認済み】docs/migrations/rust/2026-11-30-parity/audit-read-filters.tsvでは、対象条件の一覧・詳細について権限、件数、ID順序などを比較している。記録済みの差は、空safeMetadataの省略と{}、存在しない暦日への応答、ミリ秒未満のfrom境界での件数である。同じ資料は全入力や全保存行の同等性を証明するものではない。
- 【観察・既存試験で確認済み】contract-reapproval-audit.tsvでは複数項目変更時のchangedFieldCountに差があり、project-membership-parity.tsvでは列挙されたRole変更条件の監査行数などを比較している。いずれも対象条件に限る。
- 【原典に基づく対応】旧src/control-server/audit/audit-event-query.tsとpersistence/audit-event-store.tsのsearch、searchPage、readは、製品の監査一覧・詳細routeで利用される。Rust crates/awop-control-plane/src/browser_audit.rsは認証・ProjectView認可、公開対象の絞込み、検索、詳細、保存行の投影を実装し、可視性をLIMITより前に適用する。全ての非公開subjectの境界条件と壊れた保存行の応答は今回未検証。
- 【原典に基づく対応】旧audit-event-contract.tsの分類・append検査とaudit-context.tsのactor、Project、generation、digest、日時、safeMetadata検査は共通append経路で適用される。Rustのbrowser_audit.rsは読取り時に分類フィルターや保存値を検査するが、書込み時の全検査が同等とは確認できていない。旧validateAuditRecordContextは対象src内で製品呼出元を確認できなかったため、関数がないことだけを製品差とは扱わない。
- 【原典に基づく対応と未確認条件】旧storeのappend、appendInvite、appendProviderPermissionは呼出元のTransaction内で検査・Project行ロック・sequence採番・追記を行う。旧src/auth/invite-production-composition.ts、src/auth/server-bootstrap.ts、persistence/provider-permission/execution-policy-snapshot-repository.ts等に呼出しがある。Rustではbrowser_invites.rs、invite_issue.rs、invite_accept.rs、artifact_retention.rs等に個別INSERTがあるが、対応する全呼出元の検査、ロック、競合時のrollbackと永続効果は未照合。共通Portが存在しないこと自体を移植漏れとは判定していない。
- 【提案】残る作業として、旧共通appendの製品呼出元を操作単位で列挙し、Rustの各Transaction内INSERT、入力検査、失敗時rollback、同一Projectへの並行採番を対応付ける。特にProvider permissionは旧execution-policy-snapshot-repository.tsの条件付きappendと、Rust runner_task_provider_audit.rsの別テーブルへの記録を仕様・実行経路に沿って比較する必要がある。
