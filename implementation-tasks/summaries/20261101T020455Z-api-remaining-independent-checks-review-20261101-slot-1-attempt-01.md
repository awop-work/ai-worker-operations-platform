# api-remaining-independent-checks-review-20261101 実行Summary

- Task: api-remaining-independent-checks-review-20261101
- Worker: slot-1
- Attempt: 7c92ee08-c412-4aa1-abac-d1edea312e21
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:04:55.877Z

## 実行結果

25候補すべてを現行ソースと照合し、独立した検証・結合の混在と、維持が妥当な一体の条件を分類した。全候補のファイルSHA-256は一覧と一致し、行番号のずれはない。指摘は保守性の改善候補であり、現行動作の不具合を確認したものではない。

## 変更Path

- なし

## 検証

- 候補一覧を読み、各対象ファイルのSHA-256と該当箇所・周辺条件を照合: 25/25候補でハッシュ一致。指定された読み取り専用条件に従い、テスト・DB・ネットワーク操作は実行していない。

## Findings

- 報告（未検証）: 共通提案: 以下の独立検証は既存の評価順に沿って分ける。事前にすべてのpropertyを読み直したり、getterの評価回数・短絡・例外処理を変えたりせず、現在の拒否値、HTTP応答、認可境界を維持する。検証条件自体を緩めない。
- 報告（未検証）: 候補2、8: src/app/api/projects/[projectId]/human-gates/route-implementation.ts:408 と src/app/api/projects/[projectId]/requests/route-implementation.ts:260 はcontextの形状、contextのProject、decisionのProject、sessionのuser結合を一つのguardに混在させている。形状確認の後に各結合を順番に分け、同じunavailable応答と例外境界を保つ。Projectはデータ分離単位であり、requirements/02-project-access.md:36、89が本人性とProject境界の維持を求める。
- 報告（未検証）: 候補4と周辺: src/app/api/projects/[projectId]/maps/repository-view.ts:52、56 はrecord形状とanalysisBindingId、さらにissuedAt・expiresAt・startedAt・lastReportedAtの独立した検証を結合している。順序を保って分け、各nullable日付の判定は一体に保つ。候補3のphase列挙は同一フィールドの許容値なので維持。
- 報告（未検証）: 候補5: src/app/api/projects/[projectId]/members/route-implementation.ts:354 はuserIdとdisplayNameの検証を混在させる。userIdの後にdisplayNameの型・値制約をまとめて判定する。
- 報告（未検証）: 候補10、11: src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:283 はuserIdとversion、src/app/api/projects/[projectId]/route-implementation.ts:370 はprojectNameとprojectVersionを結合する。それぞれ独立したフィールドを分け、versionの数値・整数・範囲の絞り込みは一体に保つ。
- 報告（未検証）: 候補12、14と周辺: src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:68、73 と src/app/api/projects/[projectId]/settings/route-serialization.ts:212、219 はrunnerIdとdisplayName、status・reconnecting・reconnectStatusの各入力検証を混在させる。各フィールドの検証を順に分けた後、既存のisConsistentRunnerConnectionによる状態間の整合性判定は維持する。
- 報告（未検証）: 候補15と周辺: src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-serialization.ts:215、220 はprojectIdとtaskIdの結合、およびtaskCommentId・authorUserId・authorDisplayNameの独立検証をまとめている。各IDと表示名の検証を順に分ける。候補16のbodyの型・内容制約は同一フィールドの検証なので維持。
- 報告（未検証）: 候補17: src/app/api/projects/dashboard-read/route-serialization-task-details.ts:35 はmapVersionId・mapKind・status・versionNumberの独立した必須検証を一つにまとめている。各フィールドごとに分ける。
- 報告（未検証）: 候補18〜21: src/app/api/projects/dashboard-read/route-serialization.ts:127、150、182、252 はそれぞれWaiting、Runner、Human Gate、Evidenceの複数の独立フィールドのnull検証をまとめている。各関数内で既存の読み取り後、既存順に各フィールドを判定する。共有DTOに属することだけでは同一の判断にはならない。
- 報告（未検証）: 候補22の周辺: src/app/api/projects/dashboard-read/route-serialization.ts:287、292、293 はprojectIdとtaskId、dependenciesとvalidation、artifactsとevidenceの別々の必須検証を結合している。既存順で分ける。候補22自体の:353はWAITING状態とwaiting値の対応関係という一つの不変条件なので維持。
- 報告（未検証）: 候補24、25: src/app/api/runner/v1/tasks/claim/route-implementation.ts:75 はsession結合とrestoreGenerationの妥当性を、src/app/api/runner/v1/tasks/read/route-implementation.ts:75 はrunner・session・restoreGenerationの結合を混在させる。各軸を既存順に分け、同じ認証エラーをthrowし、型・整数の短絡と後続port呼び出し前の拒否を保つ。
- 報告（未検証）: 候補1、6、7、9、13、16は現状維持: それぞれreason、taskKind、displayState、sequence、repository displayName、comment bodyという単一フィールドの型・値制約または許容値である。候補9のnumber/bigint別の非負判定も同じsequenceの検証である。
- 報告（未検証）: 候補23は現状維持: src/app/api/runner/v1/remote-cancel/results/route.ts:44 は異なるエラー型から同一のstale結果を409へ写像する代替経路であり、別の認可・状態判断を混ぜていない。型ガード、code読み取りの短絡順、および後続503への優先順位を保つ。
- 報告（未検証）: 周辺で確認した追加候補: src/app/api/projects/dashboard-read/route-serialization.ts:105、216 はそれぞれConflictおよびArtifactの独立フィールドのnull検証を結合する。src/app/api/projects/dashboard-read/route-serialization-task-details.ts:68、72 もstatusとrepositoryId、readOnlyとaiUsageを結合する。各所有関数で評価順を保って分けられる。
- 報告（未検証）: 検証提案: 実装時は既存の対象シリアライズ・認可・Runner routeテストを優先し、不正フィールド、異なるProject／user／runner／session／generation、同じエラー応答と短絡順を確認する。既存テストの個別ケースと実行結果は今回確認しておらず、追加テストの要否は未確定。

## Follow-up

- なし
