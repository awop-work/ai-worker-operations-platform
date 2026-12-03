# AWOP-10-35-C2: Protocol CIの重複Compiler工程を除く

- 状態：DONE（同一Jobの重複Compiler整理を局所受入。Hosted比較・最終統合は親へ残す）
- 優先度：P0
- 見積もり：1人日
- 対応要件：AWOP-10-35、利用者指定計画フェーズ1-E
- 対応AC：該当なし（利用者依頼）
- 依存：既存の登録／Finalizer抽出とNode24更新を含む現作業Source。Consumerのpin更新・外部公開には依存しない。

## 目的

同じJobで公開Contractのstrict Buildを1回に揃え、全TestとPackage確認を維持する。独立noEmitと、Package確認のprepareによる不要な再Buildを除く。

## Write Scope

- `protocol:.github/workflows/ci.yml`

## 対象

- [x] 受入済みの独立typecheck削除を登録Repositoryの現在候補へ反映し、既存CI Worktreeを保持する。
- [x] 同じJobの `npm test` がstrict／noEmitOnError Buildと全Testを完了した後のPackage確認を `npm pack --dry-run --ignore-scripts` とする。

## 対象外

Package scripts、Source、公開export、prepare、依存、lockfile、Testの変更。他Repositoryへの変更。Commit／外部変更操作。

## 受け入れ条件

- [x] 設定とnpm既定動作から数えるCIのCompilerは独立noEmit・npm testのemit・packのprepareの3回からnpm testの1回へ減る。Job／起動条件／順序／依存準備・全Test・Package確認・公開JSと型生成を維持する。公開prepare／scripts／exports／Source／依存は変更しない。
- [x] 現在Sourceのclean strict Buildと全既存Test成功、全12公開入口、全生成物と配布メンバーを確認する。CIと同じnpm11.9.0でpackのscripts有効／無効を比較し、生成bytes・メンバー・integrityが一致する。現在入力と記録を照合し、同じ成功済み全体Testを繰り返さない。
- [x] Compiler回数と同条件の局所wall／user／system比較、diff check・独立レビューを記録する。Hosted時間やRunner CPU負荷の改善率、Git Consumerの実再Installは未確認として親へ残す。

## 検証

- [x] 現行tsconfigの同一性、strict／noEmitOnError、Test収集対象を照合する。
- [x] [最終Sourceのlifecycle検証](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C2/20261023T041422Z-coordinator-final-lifecycle.md)と実差分を突合し、Packageと公開入口を確認。最終62入力が一致したため、成功済み190 Test・比較probeは再実行していない。

## 元要求・今回の作業・証拠の対応

| 元計画1-Eの要求 | 今回の作業・確認 | 判断に使う証拠 |
| --- | --- | --- |
| 型検査・Build・Test・packの重複を整理 | CIの独立Typecheckを削除し、最後のpackにだけ--ignore-scriptsを追加。変更するのはWorkflow1ファイルのこの2点 | 現Workflow全文、package.jsonのbuild／typecheck／test／prepare、npm11.9.0のlifecycle比較 |
| 公開Contract検証を維持 | npm testによるstrict Buildと全Testをpackの前に保持。公開prepareとexportsは変更しない | C4最終候補で190/190成功。74生成ファイル・76配布メンバー・integrityの一致。12 exportsのJS／宣言の配布確認 |
| 同じ入力で効果を確認 | 成功済み検証の入力を照合し、重複Compilerの除去を確認 | [最終62入力の照合とpack比較](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C2/20261023T041422Z-coordinator-final-lifecycle.md)。wall3.38→0.42秒、追加Compiler1→0回。旧59入力の計測は旧記録として保持。Hosted短縮率は未計測 |

今回担当者が実行するのはWorkflow編集、上記最終62入力Hashの再計算、公開入口・配布証拠の突合、git diff --checkである。最終190 Testは受入済みC4 Workerの実行をCoordinatorが直接確認した結果、最終pack比較はCoordinatorが実行した結果を使い、担当者自身の実行として報告しない。入力が一致しなければ再利用を止め、相違を調査する。過去のCI用Worktreeは編集せず保持し、登録Repositoryの既存作業Branchでこの2点だけを編集する。

## 実装メモ

読み取り専用調査 `ci-review-runner-protocol-20261022` の現試行ReportをCoordinatorが受入済み。追加Testは実装の写しになるため作らず、既存Contract／entrypoint TestとPackage検証を使う。2026-10-23にnpm11.9.0のlifecycleを局所確認したため、同じCI工程の追加整理へ進む。過去の受入は以下に保持する。

2026-10-22: [実行Summary](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C2/20261022T134938Z-slot-2-attempt-01.md)と実差分を照合し、Jevの条件別評価後に受入。189/189 Test、Package 66 files／12 exportsのJSと宣言、diff確認に成功。除去した独立型検査は局所1.402秒、clean testは9.658秒、Package確認は0.548秒。Hosted CIの短縮率は未計測。Commit／Pushなし。

## 現在の基点

C4を受入済み。今回のCI変更はそのSource・190 Test・74生成物／76配布メンバーを基点とする。旧59入力の証拠だけで新Sourceの成功を主張しない。今回WorkerはCI2点編集と入力・実行済み結果の突合を担当する。独立CIレビューはWorkerの完了報告後にCoordinatorが行い、3条件を確認してから正式受入する。

2026-10-23: 最終Workflowの独立レビューで修正要求なし。Jevの3条件評価はいずれもSATISFIEDかつ閾値以上で、Coordinatorが実差分・実行記録を確認して正式受入した。[最終受入](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C2/20261023T043400Z-coordinator-acceptance.md)を参照。Commit／Pushなし。
