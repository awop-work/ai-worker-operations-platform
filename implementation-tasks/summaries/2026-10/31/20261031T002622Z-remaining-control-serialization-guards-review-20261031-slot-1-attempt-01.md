# remaining-control-serialization-guards-review-20261031 実行Summary

- Task: remaining-control-serialization-guards-review-20261031
- Worker: slot-1
- Attempt: d711490a-4342-4e4a-8160-6187fe8663a1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T00:26:22.540Z

## 実行結果

指定された5ファイルの現在の変更済み判断ロジックを確認し、独立したチェックが混在する残存箇所を特定した。指摘は保守性に関するもので、現時点の動作不良を断定するものではない。

## 変更Path

- なし

## 検証

- git diff -- 指定された5ファイル: 現在の未コミット差分を読み取り専用で確認した。
- 対象ソースと requirements の該当箇所を読み取り: 5ファイルすべての変更済み判断ロジックを確認した。テスト実行は禁止されており、対象テストも指定された読取範囲外のため未確認。

## Findings

- 報告（未検証）: 認可結果の結び付け: src/app/api/projects/[projectId]/maps/route-input.ts:206-210 は、Project contextと結果のProject一致、および結果のユーザーとセッションの一致を同じORにまとめる。前者が失敗すると後者のreadは行われず、いずれもunavailableを返す。Projectと本人の照合を順番を保って分けると、一方の規則変更時に他方を見落としにくい。関連要件: requirements/09-interface-and-artifacts.md:113、requirements/12-acceptance-scenarios.md:65。
- 報告（未検証）: 独立した対象ID: src/app/api/projects/[projectId]/human-gates/route-serialization.ts:621-625 は期待Projectと期待Human Gateの一致を一つに束ねる。同様に requests/[requestId]/plan/route-serialization.ts:114-118,194-198、requests/route-serialization.ts:387-392,429-433,562-566,805-809 は、Project・Request・Plan・Contract・Requester等の異なる親／主体の照合を束ねる。各式は左から短絡し、最初の不一致でnullを返す。個別のguardに分ける場合も既存のread順と短絡を維持する。関連要件: requirements/09-interface-and-artifacts.md:50,113、requirements/04-workflow.md:100。
- 報告（未検証）: Mapの異なる判断: src/app/api/projects/[projectId]/maps/route-serialization.ts:179-184 はrelation kind、status、任意evidence IDの検証を混在させる。:241-248 はMap VersionとRepositoryのID、versionNumberとversion、baseCommitShaとsourceDigest、異なる配列をそれぞれ同じ条件で検証する。各値はguard前に読み取り済みで、各条件は左から短絡し、失敗するとnullを返す。意味の異なるフィールドを個別に検証すれば、契約変更の影響箇所が明確になる。関連要件: requirements/09-interface-and-artifacts.md:91,95。
- 報告（未検証）: Task Planの状態とフィールド: src/app/api/projects/[projectId]/requests/[requestId]/plan/route-serialization.ts:201-215 はPlan IDとContract Version ID、revisionNumber・status・version、日時とtasks配列をそれぞれまとめる。:124-125 は必須titleと任意overviewをまとめる。値は先に読み取り済みで、各検証は左から短絡し、失敗するとnullを返してTaskのシリアライズを行わない。独立したID・状態・フィールドのguardを分け、同じ順序を維持する。関連要件: requirements/12-acceptance-scenarios.md:19。
- 報告（未検証）: ContractとApprovalの状態・内容: src/app/api/projects/[projectId]/requests/route-serialization.ts:395-408 は異なるID、versionNumber・contract・contentDigest、日時・repositoriesをまとめ、:439-444 はbranch・commit・scope digestをまとめる。:569-575 は承認decision・reason・decidedAtを混在させる。先行検証の失敗は後続検証を短絡し、nullを返す。contractのparseと各フィールドのreadはこれらのguardより前に行われるため、分割時も先行readや検証順を変えない。関連要件: requirements/09-interface-and-artifacts.md:136、requirements/12-acceptance-scenarios.md:19。
- 報告（未検証）: Evidenceと会話の独立フィールド: src/app/api/projects/[projectId]/requests/route-serialization.ts:629-635,646-654 はEvidence・Task・Execution等のIDや異なる内容フィールドを束ねる。:655-660 はCONFIRMED状態、safeSummary、createdAtを混在させ、:812-815,822-827 は会話IDとauthor ID、messageKindと本文をまとめる。各条件は左から短絡しnullを返す。safeSummaryのcloneは状態判定より前に実行され、条件内のsafeSummary再読取はstatusが有効かつclone結果がnullのときだけ行われる。この順序を保ってguardを分ける。関連要件: requirements/09-interface-and-artifacts.md:35,136,204。

## Follow-up

- 実際に確認したファイル: src/app/api/projects/[projectId]/human-gates/route-serialization.ts、src/app/api/projects/[projectId]/maps/route-input.ts、src/app/api/projects/[projectId]/maps/route-serialization.ts、src/app/api/projects/[projectId]/requests/[requestId]/plan/route-serialization.ts、src/app/api/projects/[projectId]/requests/route-serialization.ts。
- 読取範囲にテストと呼出元が含まれていないため、各指摘の既存テストによる保護状況と、変更前後の実行時のread・effect順序は未確認。実装修正時は該当テストを確認し、null／unavailableの結果と短絡順序を検証する。
