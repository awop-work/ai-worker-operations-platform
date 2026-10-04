# AWOP-05-10-R39: Runner受領意思Migrationの最終回帰検証

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md 8.2
- 依存：AWOP-05-10-R35（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的

R35の受領意思Migrationを含む最終PR Snapshotで、既存の空baseline／forward migrationと現Schemaの比較を成立させる。Coordinatorのnpm run checkはprisma-baseline.testのRunner列比較だけで失敗した。期待にはreceipt_intent／setup_completed_atがあるが、forward projectionに含まれていない。原因を確認し、Migrationの意味と厳密な比較を保って最小修正する。テストをskipしたり比較項目を削ったりしない。実装・Schema・R35 Migrationの挙動は変更しない。

## Write Scope

- `tests/integration/prisma-baseline.test.ts`

不足するScopeはCoordinatorへ返す。通常Checkout、他者差分、秘密・DB・外部サービス、Commit／Pushは操作しない。

## 検証・引渡し

既存の対象Testを修正前失敗・修正後成功で確認し、型検査・対象Lint・diff checkを行う。重い成功済み全体検証の反復は不要。Coordinatorが最終checkの不足工程とCIを確認する。必要な入力は既存Prisma toolのみであり、Database URLやDB resetは不要。

## 受け入れ条件

- [x] 全forward Migrationの累積と現Schemaを厳密に比較でき、R35追加列を正しく含む
- [x] 対象Test・型検査・Lint・diff checkが成功し、skipや比較弱化がない
- [x] 変更が対象Testに限定され、受入済み製品挙動とMigrationを変更しない

## Coordinator受入

completed Reportを確認・回収。R35 MigrationのALTER TABLE／ADD COLUMNが非引用識別子である一方、既存projectionが引用形式だけを読んでいた。二つの解析regexを非引用にも対応させ、全列・制約・index・外部キーの厳密比較は保持。修正前失敗と修正後の必須二件成功、型検査・対象Lint・diff checkを確認した。任意のPrisma生成／DB resetケースは実行条件なしでskipであり、実DB Migrationの代替とはしない。R35実DB必須Gateは既存Evidenceを維持する。対象Test一ファイルだけの変更で三ACを満たす。
