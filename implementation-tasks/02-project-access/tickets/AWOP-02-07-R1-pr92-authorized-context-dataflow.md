# AWOP-02-07-R1: PR #92 認可済みProject Contextの下流接続

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/10-deployment-and-quality.md` 18.1
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-02-07
- 依存：AWOP-02-07-D0〜D3、PR #92レビュー指摘

## 目的

D3の専用Integration Testを、Browser／Runnerの実認可入口が返す`ALLOWED.projectContext`をQueue／Artifactの実データフローへ渡す検証へ修正し、認可拒否時に下流Repositoryへ到達しないことを証明する。

## Write Scope

- `tests/integration/awop-02-07-project-scope.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-07-R1/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の認可入口、Queue／Artifact Repository、Audit Writer、Schema／Migration、Ticket状態、共有設定は変更しない。テストの正常系で`createProjectContext`または`createProjectScopePrincipal`を直接発行して認可結果を代用しない。必要なContextとPrincipalはBrowser／Runner認可結果から取得する。

## Coordinator開始ゲート（2026-09-08）

- PR #92のHead `8877f5a`、専用Group Branch `coordination/awop-02-07`、Integration target `main`を確認した。
- AWOP-02-07-D0〜D3とQueue／Artifact契約は受入済みで、専用`awop_test`を利用できる。Write ScopeはD3の専用Integration Testと新規Summaryに限定する。
- 要件4.5／18.1が要求するBrowser／Runner／Queue／Artifactの認可分離と、レビュー指摘の下流到達性を確認するため、`local-test-db`で実行する。

## 対象

- [ ] Browser／Runnerの`ALLOWED.projectContext`を、対応するQueue claimとArtifact create/readへ直接渡す
- [ ] Project B、失効Membership、Runner偽装またはVerifier拒否の結果が`DENIED`となり、Queue／Artifactの副作用と下流呼出しを発生させない
- [ ] Project IDだけで作ったContext／独立にMintしたPrincipalが正常系の証拠になっていないことをテストから除く

## 対象外

- 製品認可・Repository実装の変更
- 新しいProject Scope API、Queue／Artifact業務状態、Auditイベント
- Repository全体のFull Check

## 受け入れ条件

- [ ] Browser／Runnerの実認可結果が返した同一Projectの`projectContext`だけで、Queue claimとArtifact create/readが成功する
- [ ] 認可結果が`DENIED`のとき、Queue／ArtifactのRepository callとDB／Volume副作用が発生しない
- [ ] Project ID／Record ID単独またはテスト内の独立Context／Principal発行で下流操作を通過させない

## 検証

- [ ] 専用`awop_test`を明示opt-inしたD3 Integration Test（非Skip、既存Rollback／Cleanupを含む）
- [ ] 対象TestのLint／Typecheck
- [ ] `git diff --check`

## 実装メモ

Browser／Runnerの各Operationに対応する認可呼出しをテスト内で明示し、その返却Decisionを下流へ渡す。拒否経路は副作用件数だけでなく、下流関数の呼出し有無も確認できるようにする。Repository全体回帰はPR CIへ委譲する。
