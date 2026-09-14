# AWOP-10-21: Artifact RepositoryのLifecycle／Cleanup境界整理

- 状態：DONE
- 優先度：P2
- 見積もり：2.5人日
- 対応要件：なし（既存Artifact Contractの保守性整理）
- 対応AC：該当なし（既存Contractと挙動を維持する構造改善）
- 依存：AWOP-09-08-R11、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`control-plane`

## 目的

`awop-control-plane`の`artifact-repository.ts`に同居するArtifact作成・読取LifecycleとCleanup／削除回復状態機械を、既存Facade・公開Port・Transaction順序を維持したまま、変更理由ごとの実装Moduleへ整理する。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/persistence/artifact-cleanup-repository.ts`（必要な新規内部Module）

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Schema、Migration、Packageは変更しない。既存の`artifact-repository.ts`から解決される公開Port・型・Factory・Errorは維持する。

## 対象

- [ ] Artifact create／read／metadata／body経路とCleanup／plan deletion／retry／recovery経路を責務に沿って分離する
- [ ] 既存Callerの公開ImportとArtifactRepository Facadeを維持し、CleanupのData ownerとLifecycle state ownerを一つに定める
- [ ] Project scope、Quota／size validation、staging ownership、audit、serializable transaction、body storageの作用回数・順序・失敗契約を維持する

## 対象外

- Artifactの保存形式、Quota、Retention、Delete／Cleanup状態、Error code、公開Contractの変更
- Storage、Database、Audit、認可、Retry／Recoveryの仕様変更
- Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした新しいRepository階層、状態複製、汎用Context、互換Layer

## 受け入れ条件

- [ ] 既存ArtifactRepository Port／Factory／Error／型と全Callerが破壊的変更なく解決する
- [ ] Create／ReadとCleanup／Recoveryの責務が新Module間で二重所有されず、Facadeの公開入口が一意である
- [ ] Artifact storage、share、project scope、cleanup transactionの既存Unit／Integration Testが同じ結果になる
- [ ] body put／read／delete、audit append、retry／recoveryの実行順と回数が維持される
- [ ] 変更PathがWrite Scope内の実装ファイルだけである

## 検証

- [ ] `npm run typecheck:repository-remaining`または対象Sourceを含む所有RepositoryのTypeScript typecheck
- [ ] `npm run build:repository-remaining:compiled`または対象Sourceを含む所有Repositoryの同等TypeScript build
- [ ] `npm run typecheck:control-plane-tests`
- [ ] Artifact storage／share／cleanup／project scope Unit・Integration Test
- [ ] quota／size／scope／stale／retry／recoveryの否定経路
- [ ] `git diff --check`

## 実装メモ

行数削減ではなく、Artifact本体LifecycleとCleanup／Recoveryの変更理由を分離する。Transaction callbackの所有者と既存のFailure helperを複製せず、公開Facadeから内部Collaboratorへ一方向に依存させる。
