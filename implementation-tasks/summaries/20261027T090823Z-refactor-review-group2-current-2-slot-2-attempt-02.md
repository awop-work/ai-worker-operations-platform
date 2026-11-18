# refactor-review-group2-current-2 実行Summary

- Task: refactor-review-group2-current-2
- Worker: slot-2
- Attempt: af2634c3-2f56-4ed3-bcf7-f6dce9bd6b2c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T09:08:23.422Z

## 実行結果

10ファイルのSHA-256は指定値と一致した。旧M1のruntime predicate経由の中継は解消されている。一方、claim transactionにはcontract所有シンボルの内部中継が残る。残りの候補は、呼出元・要件・関連テストの照合が完了していないため未確定とする。

## 変更Path

- なし

## 検証

- shasum -a 256（指定された10ファイル）: 全ファイルがTASK_CONTRACTのcurrentSha256と一致。
- 静的調査: 対象ownerの一部、旧M1の参照、関連要件を確認。コード、テスト、DB、外部サービスは実行していない。

## Findings

- 報告（未検証）: {"repository":"control-plane","path":"src/app/api/runner/v1/finalizer/route.ts","currentSha256":"5ecacb748fbc6bb05b6d14f04179c46a98dc1b39dc9f9187da43d79b71bda1ed","decision":"UNRESOLVED","rationale":"POSTの認証、Generation照合、Project認可、実行委譲とHTTPエラー変換を確認。実行側のstage判断と関連テストの照合が未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/analysis/map-node-rename-merge-split.ts","currentSha256":"dd11fb93c3c47466260c9e19b3b9d1c4d46f5ff3c39d70c6cb3943f3ad7c27dd","decision":"UNRESOLVED","rationale":"候補の単数・配列正規化と操作別分類への委譲を確認。各操作owner、呼出元、Map要件とテストの照合が未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/persistence/artifact-lifecycle/persistence.ts","currentSha256":"a8f5b0465c3e9d73f5206bd7f356c7aa62f0cde7d2bc4c616f36833147173e57","decision":"UNRESOLVED","rationale":"Project行ロック後の非DELETED容量集計とbigint比較、およびstorage・stagingの呼出しを確認。関連テストと各transaction経路の全照合は未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/persistence/human-gate-read-repository.ts","currentSha256":"e4ab20bd6f0f8b8662ace41e2964f4ea6df445a2021bb8dd2a078d3ad47a429e","decision":"UNRESOLVED","rationale":"エラーメッセージ生成、viewer条件付きqueryと返却identity検証を確認。呼出側の認可境界と関連テストの照合が未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/persistence/repository-ownership/repository-ownership-input.ts","currentSha256":"c7107fc51741c08e77701e53e5da184c9b8bdf52b22ce86bec3ff651758d83b3","decision":"UNRESOLVED","rationale":"URLのscheme・credential・query検査とdefault port除去を確認。全形式の正規化経路、所有権判断と関連テストの照合が未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/persistence/task-assignee-repository.ts","currentSha256":"3d1dbf6a42c99b82f5229b6fa3b7a12b4cdd92aa63e8d703f17835d06ee8d3d4","decision":"KEEP","rationale":"旧M1の対象だったconflict predicateは6行でruntimeの所有元から直接importされ、186行のエラー変換に使用される。modeとviewはFORBIDDEN優先を保持し、changeはロック後に権限・状態を再読する。receiptの解除や割当方針を変更する根拠は確認されなかった。要件はrequirements/06-task-assignment.md:35-39。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/persistence/worker-task-proposal-reservation.ts","currentSha256":"952af29b71e305731cf2a453b483573cb83b640eba4e2b6b294fe5b546fcb03d","decision":"UNRESOLVED","rationale":"handoffErrorCodeの境界検証とcommit・release・completeの別々の状態判断を確認。呼出元とlifecycle要件・テストの照合が未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts","currentSha256":"2f6e3856c2f796e14484ce72eced4a14fb38625369997ca1eef2c0eaa46c2160","decision":"UNRESOLVED","rationale":"snapshot readerの選択・adaptationとreconciliation後のroutingを確認。reader aliasの全利用元と関連要件・テストの照合が未完了。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts","currentSha256":"a33e1c56bbda41715dabce94c796f1f3188a5ae11450a2b3be33f4b94551d104","decision":"FIX","rationale":"旧M1で挙げられたruntime・admission・input・resumeのforwarding exportは確認した範囲では除去済み。ただし41行のexport blockはtransaction-contract所有のerror・型を引き続き中継し、queue/queue-repository.ts:62-66はresume型、web-self-task-receipt.ts:9はerror helperをこのorchestration moduleから取得する。contract変更時に不要な依存関係を維持するため、全参照を確認して既存contract ownerへ直接importし、この中継exportを除去するのが最小修正。error symbolの同一性、error発行、import初期化、transaction・replay・stage・CAS・Outboxの動作を保持する。stage判断そのものの変更は提案しない。"}
- 報告（未検証）: {"repository":"control-plane","path":"src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts","currentSha256":"e18bbf78cc8ac9e5f5f9f6c3a3f816ed213ea77916bcbc6139f4afa60927259b","decision":"UNRESOLVED","rationale":"task scope aliasの優先順位とcanonical化、command全体のidentity・scope照合を確認。aliasの利用元と関連テストの照合が未完了。"}

## Follow-up

- UNRESOLVEDの8件について、対象ownerの残り、代表的な呼出元、該当要件とテストを小さな範囲で確認する。
- claim transactionのcontract中継について、全consumerと公開境界を確認したうえで直接importへの変更範囲を確定する。
