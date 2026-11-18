# remaining-status-guards-review-20261101 実行Summary

- Task: remaining-status-guards-review-20261101
- Worker: slot-1
- Attempt: 70aef93a-fbd7-4319-86a5-f26b38aebdd2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T14:13:22.871Z

## 実行結果

指定された7ファイルの現在の条件と差分を確認した。独立した認証・認可・identity・失効条件が混在する残存箇所を改善候補として報告する。挙動の不具合を断定するものではない。

## 変更Path

- なし

## 検証

- git diff、rg、shasum による読み取り専用調査: 指定ファイルの条件、差分の関連箇所、既存テストを確認。契約に従いテストとネットワーク操作は実行していない。

## Findings

- 報告（未検証）: 認証: src/control-server/runner-transport/runner-authentication.ts:470 は credential の不在、status、revokedAt、期限を混在させ、:652 は session の不在、runner identity、generation、status、closedAt を混在させる。:803 も origin、revocation、期限、status を混在させる。各軸を現在の評価順のまま分け、同じ失敗応答を返すことが最小候補。:346 の credentialId と runnerId も別 identity 軸。SHA-256: 9f61d6c1d548b4bff4406d5657220e83493c4a3c0768b719f0529003b99ffa65。既存テストは tests/unit/awop-07-12-r6-runner-authentication.test.ts:208、:289、:346 に reconnect・期限切れ・失効の経路がある。
- 報告（未検証）: Membership: src/control-server/persistence/human-gate-decision-repository.ts:902、src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:698、src/control-server/persistence/project-dashboard-read-model-reader.ts:340、:398、:916、および src/control-server/persistence/project-dashboard-read-model-mapping.ts:307 は、対象 identity、role、status、leftAt の複数軸を同じ guard に置く。順次評価に整理する場合も不在チェックと property getter の順番、元の拒否結果、Human Gate と Repository Ownership の transaction 内再確認を維持する。reader の :943 は配列 predicate であり、同じ短絡評価を維持できる改善に限る。関連テストとして tests/integration/awop-07-07-c2-gate-auth-race.test.ts、tests/unit/control-server/repository-ownership/repository-ownership.test.ts、tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts がある。各軸を単独で不正にしたケースの網羅性は未確認。
- 報告（未検証）: Session と実行の有効性: src/control-server/persistence/runner-finalizer-command-queue.ts:608 は session 不在、runner identity、generation、status、closedAt を一つの SESSION_STALE 判定にまとめる。src/control-server/workflow/execution-validity.ts:394、:403、:609、:1090、:1122 は claim または lease の status と releasedAt を同時に確認し、:1211 は session identity、generation、status、closedAt をまとめる。:1100 は旧 lease の RELEASED と releasedAt が揃うことを確認する状態条件で、独立軸の単純な分割を要求しない。:365 と :377 付近には runner と session、複数の expected identity が残り、対応する waiting 経路では既に分けられている。既存の戻り値と評価順を維持すること。関連テスト tests/unit/awop-06-08-resume-priority-execution.test.ts:312、:336 は restore と lease の異常経路を扱うが、各フィールド単独の保護は未確認。
- 報告（未検証）: Dashboard の結果照合: src/control-server/persistence/project-dashboard-read-model-mapping.ts:416、:421、:425 は project・operation・generation、result の存在、command/result identity と status をそれぞれ一つの長い条件にまとめる。特に :425 は identity と結果状態が混在するため、元の continue と getter の評価順を保った意味単位の整理が候補。:420 の selectedTasks.add は現位置を変えない。既存の関連テストは tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts と tests/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts。個々の mismatch の網羅性は未確認。
- 報告（未検証）: 除外: project-dashboard-read-model-mapping.ts:660 の OPEN／closedAt は状態の組合せの整合性そのものを検証している。runner-authentication.ts:807 の ACTIVE／PREPARED は同一 status の許容値、各 Prisma where の status と時刻条件は原子的な DB フィルターであり、単に複数項であることを理由に分割しない。
- 報告（未検証）: 確認したソースの SHA-256: human-gate-decision-repository.ts 2c2a459757399150d5b06176e4d37f3de2dc2d61b704ff3cdbe99b8e1094951e; project-dashboard-read-model-mapping.ts d315a987aa7f8619601f07b377b4ef125a1325d3105c123db0cd03d679f9ea51; project-dashboard-read-model-reader.ts 06e58a71b9fcfdb5ebb95799bb779a205f095b6ce900cd12ee8e46bb493a46e1; repository-ownership/repository-ownership-repository.ts 346d3aa330b4dae6239aa88151218491dbd21077c3ec6ce1a2b22039a2b62cad; runner-finalizer-command-queue.ts cff83b46d081bb7b2c838e5e6cad298bb2a61ceabfa67d7c754c52158e2d0f37; runner-authentication.ts 9f61d6c1d548b4bff4406d5657220e83493c4a3c0768b719f0529003b99ffa65; execution-validity.ts b762b0de0587e40b5459237cf4b21c2ccd99da9ebf55b91cafdd15a062c5058c。

## Follow-up

- なし
