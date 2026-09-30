# AWOP-11-02-R2: DEMO作成境界と固定Source受入の整合

- 状態：DONE
- 優先度：P1
- 見積もり：1人日（PRレビュー修正）
- 親チケット：[AWOP-11-02](./AWOP-11-02-demo-reset.md)
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.4、[12](../../../requirements/12-acceptance-scenarios.md) AC-09、AC-13、[B-05](../../../requirements/13-decisions.md)
- 対応AC：AC-09、AC-13
- 依存：AWOP-11-02-C0、固定Demo Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58`、専用ローカル`awop_test`
- 所有Repository：`awop-control-plane`、`ai-worker-operations-platform`

## 目的

Control Plane PR #119のレビュー修正で追加したDEMO作成境界を正式Scopeと再生成手順へ反映し、実Demo固定Commitの受入と合成SourceのCI回帰を区別する。

## Write Scope

Control Plane：

- `src/control-server/demo/demo-project-creation.ts`
- `scripts/demo/create-demo-project.ts`
- `docs/dev/demo-project-creation.md`
- `package.json`、`tsconfig.repository-remaining.json`（運用コマンドのCompileと実行登録）
- `tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts`
- `tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts`
- `tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts`
- `tsconfig.control-plane-tests.json`、`.github/workflows/ci.yml`（対象Test登録）

仕様Repository：このTicket、C1の修正Evidence、親の補足、領域一覧・実行順、`docs/dev/demo-project-reset.md`。

## 対象

- [x] server-ownedのローカルDEMO作成コマンドと利用手順
- [x] 実Demo固定Commit受入と合成Source CI回帰の分離
- [x] 正式Ticket、Scope、再生成Runbookと実装Evidenceの同期

## 受け入れ条件

- [x] server-ownedのローカル運用コマンドはloopbackの`awop_demo`／`awop_test`だけに接続し、既存Ownerとcurrent Restore Generationを確認する
- [x] Project RepositoryのTransactionでDEMO、Admin Membership、Map Version 0、自動Commit／Push／Draft PR作成ONを生成する
- [x] Browserの通常Project作成はSTANDARD／3設定OFFを保つ
- [x] 正式C1は実Demo固定CommitのCloneを照合し、同じ製品初期解析経路で非Skip成功する
- [x] 合成SourceのCI回帰は別のTest名・ファイルで実行し、固定Demo受入を代替しない
- [x] 再生成RunbookはローカルDEMO作成コマンドと作成時の3設定ON確認に一致する

## 対象外

Demo Sourceの公開・変更、Private Repository用Credentialの新設、Staging／本番DBへの接続、既存Project／Remote Resourceの削除、Workflow専用分岐。

## 検証と受入（2026-09-30）

- [x] 対象TestのCompileとLint、Markdown参照と`git diff --check`
- [x] 実Demo固定Commitと合成Sourceを専用DBで非Skip実行
- [x] Demo作成時の3設定ON、通常Projectの3設定OFF、Map進行、別Project非混入、専用Schema残存0件

Control Plane PR #119のCommit `dca4868`で運用コマンドと3設定の検証を追加し、CI Run `36661356389`のCritical database gatesは24 pass、0 fail、0 skipだった。ただし当時のC1入力は合成Sourceだったため、この結果を固定Demo受入へ算入しない。

Control Plane Commit `b9ee7cc`で、実Demoの固定Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` を読み取りCloneして照合し、実Demo受入Testと合成回帰Testを同じ製品経路Helperで分離した。Node 24・専用`awop_test`の隔離Schemaで両Testを実行し、2 pass、0 fail、0 skip。`npm run test:demo:acceptance:compiled`でも実Demo受入が1 pass、0 fail、0 skipとなり、専用Schema残存0件を確認した。DEMO作成時の3設定ON、比較用STANDARDの3設定OFF、Admin Membership、Map 0→1、別Project非混入を確認した。運用コマンドは新規作成専用で、既存Project／Remote Resourceの再初期化完了を主張しない。
