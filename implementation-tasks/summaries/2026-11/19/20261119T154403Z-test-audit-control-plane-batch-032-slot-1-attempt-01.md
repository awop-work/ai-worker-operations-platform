# test-audit-control-plane-batch-032 実行Summary

- Task: test-audit-control-plane-batch-032
- Worker: slot-1
- Attempt: 9d81c477-53ed-4ddd-ab04-a54630871afd
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:44:03.602Z

## 実行結果

静的調査の結果、6ファイルに18宣言・18ケースを確認した。生成登録はなく、展開パラメータもない。価値を主分類するとA=16、U=2、B=C=D=E=F=0。ただし実行状況は価値と重複し、18ケースすべてが現在のCI経路では実行されないD相当。Aは対象境界の重要性と確認した振る舞いに基づく保持候補であり、リポジトリ内の全テストとの完全な一意性までは保証しない。テスト実行・ファイル変更はしていない。開始時に提示されたHEADは指定baseline 926772ffe2e8b13644de942190671860012db6c7の短縮形と一致し、後続変更の証拠は見ていないが、独立したGit HEAD確認は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象6ファイル、tsconfig.control-plane-tests.json、package.json、CI workflow・database gate登録、compiled test runner、requirements/08-maps.md: 18宣言・18ケースを確認。対象6ファイルのCI登録を確認できず。実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 実行経路: tsconfig.control-plane-tests.json:38-160 のincludeには対象6ファイルの明示指定もそれらに一致する直下ファイル用globもない。:141の awop-*/**/*.test.ts は awop-* ディレクトリ配下用で直下の対象ファイルには一致しない。対象名のリポジトリ内参照検索にも該当なし。package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,71-85 はコンパイル済みテストを収集し、.github/workflows/ci.yml:33-39 は RUN_DATABASE_INTEGRATION=0 でcheckを実行する。CIのPR DB gateと手動DB gateの登録にも対象名はない。よって通常のクリーンCIビルドでは18件全て未実行。仮に個別実行経路を追加してもDB依存9件はRUN_DATABASE_INTEGRATION=1が必要で、専用ローカルテストDBも必要。残り9件はそのskip条件なし。これは静的推論でありCI実績の確認ではない。
- 報告（未検証）: tests/integration/awop-08-04-map-node-identity-migration.test.ts:509 — U: Migration 18に列追加があり旧scope checkがなく、19に識別子と旧index削除文があることを文字列検査する。前方専用移行の意図には関連するが、18全体が変更されていないことは証明できず、他の移行検証との代替性も未確認。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-04-map-node-identity-migration.test.ts:524 — A: 旧データの参照からrepositoryを復元し、2 repositoryのCode Graphを分離し、ImpactをNULLのまま残す実DB移行を検証。移行適用記録も確認する。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-04-map-node-identity-migration.test.ts:562 — A: 曖昧・未参照の旧行で移行が失敗し、全行のrepositoryがNULLのまま、旧indexが残り完了記録がないことを検証する移行atomicity。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-04-map-node-identity-migration.test.ts:622 — A: 実DBで重複Code Graph／Impact、NULL Code Graph、repository付きImpact、他projectのrepository、未知MapKindの拒否を確認し、index条件と制約も検査。共通P2010を許容するため個々のSQL拒否理由の特定は弱い。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:115 — A: Supervisor結果からImpact proposalを作り、既存Draft repositoryで保存・読出しする正常経路。in-memory境界であり実DB保証ではない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:131 — A: current Map Versionのbase commitが古いdraftと不一致の場合に拒否し、保存しない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:142 — A: server提供の関連Nodeに存在しないNodeを拒否し、project/repository/task/versionでcontext readerを呼び、保存しない。reader呼出引数の内部詳細に加えて参照境界を観測する。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:173 — A: 呼出側が偽のSupervisor contextを追加して参照範囲を拡張しようとすると入力を拒否し保存しない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:205 — A: 関連範囲外でも既にcanonicalなImpact identityの提案を拒否し、正しいproject/repository/mapKind/keyで照会して保存しない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:247 — A: 提案nodeKindがcanonical identityの種類と異なってもidentityKeyの衝突を拒否し保存しない。:205とは種類を偽装する入力が異なる。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:281 — A: タイトルはcross-project Edgeだが、実際の入力はproject-bを含むEXISTING Node。project scope unavailableを返し保存しないことを検証し、Edge自体の越境は証明しない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-05-supervisor-impact-draft.test.ts:298 — A: Edgeのsourceが選択範囲外のNodeを参照すると拒否し保存しない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-06-verified-impact-workflow.test.ts:179 — A: Prisma経由でsnapshot欠落、元Evidence保持、未確認Remoteのbaseline拒否、stale contract拒否、code変更による検証無効化、再検証とconfirmed integration後のBASELINEを連続確認し、DBのphase・evidenceを照合する。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-07-c1-baseline-apply.test.ts:126 — A: Verified Impactとconfirmed Remote evidence・incremental analysisを通してapplyし、APPLIEDとDBのBASELINEを確認する実Prisma正常経路。nodeIdentityResolverはstubである。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-07-c1-baseline-apply.test.ts:260 — U: 空の不正consistency入力が拒否され、既存DB行のphaseがPLANNEDのままであることを確認。ただしmutation到達前の入力拒否であり、実DB境界の追加価値や同一faultを検出するunit代替は未確認。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-08-c0-node-identity.test.ts:43 — A: 手動挿入した同一Node IDについて複数versionのACTIVE/PROPOSED/RETIRED/MERGEDとmerge先、複数Task参照を実DBで読戻す。schemaが履歴を保持できることを検証し、製品の更新処理自体は通さない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:55 — A: Task-repository未紐付けの保存拒否、保存成功、stale version拒否、GateのRETURN後の承認禁止・再提出・承認と順序付き履歴、recheck命令を検証。Gate永続化部分は意図的rollback内で検査され、commit後の耐久性は検証しない。D実行状況と重複。
- 報告（未検証）: tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:452 — A: 2 transactionが同じGateを読んだ後の競合で1件成功・1件conflictとなりversionを保つこと、およびbound transaction内の後続conflictで先行書込みがrollbackされることを実DBで確認。D実行状況と重複。
- 報告（未検証）: 仕様根拠: requirements/08-maps.md:66 はControl Serverの権限・参照先・Map Version確認、:148-156 は履歴と古いVersionの拒否、:168-199 はNode ID・Task Impact・Evidenceと状態を規定する。移行互換性の扱いはこれらだけで廃止と断定できないためFを付けていない。
- 報告（未検証）: B/Eは同一入力境界・観測結果・faultを満たす具体的代替を確認できなかったため付けていない。動的登録用のfor/eachは対象ファイル内にない。テスト本文内のループや複数assertは追加登録ではない。

## Follow-up

- なし
