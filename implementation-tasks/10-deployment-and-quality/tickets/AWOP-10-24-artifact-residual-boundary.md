# AWOP-10-24: Artifact実装の残存Lifecycle責務分離

- 状態：DONE
- 優先度：P2
- 見積もり：3人日
- 対応要件：なし（既存Repositoryの保守性整理）
- 対応AC：AWOP-10-21の公開Contractと挙動維持
- 依存：AWOP-10-21、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`control-plane`

## 目的

AWOP-10-21で分離したArtifact RepositoryとCleanup Repositoryに残るStorage、Compensation／Staging、Retention／Deletion／Recoveryの実装責務を、公開Facade・Lock順序・Audit・失敗契約を維持したまま整理する。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/persistence/artifact-cleanup-repository.ts`
- `src/control-server/persistence/artifact-repository-contract.ts`
- `src/control-server/persistence/artifact-repository-errors.ts`
- `src/control-server/persistence/artifact-lifecycle/` 以下の新規内部TypeScript Module

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Schema、Migration、Packageは変更しない。既存のArtifact公開Import、Factory、alias、Error identityは維持する。

## 対象

- [x] Artifact StorageとCleanupのData owner、Persistence helper、Lifecycle orchestrationを責務の所有者が明確な内部Moduleへ整理する
- [x] Compensation／Staging ownershipとRetention／Deletion／Recoveryの変更理由を混在させず、Facadeは公開入口とcompositionに限定する
- [x] Project／Task／Execution scope、Row lock、Transaction、Audit、Retry／Recoveryの順序と失敗契約を維持する

## 対象外

- API／Schema／Migration／公開Contract／Error code／Artifact状態遷移の変更
- Artifact保持日数、Quota、暗号化、外部Volume、Audit仕様の変更
- Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした汎用Layer、重複型、不要な互換Facadeの追加

## 受け入れ条件

- [x] 既存のArtifact Repository公開ImportとFactoryが同じPathから解決する
- [x] Storage、Cleanup、Compensation、Retention／Deletion／RecoveryのData ownerとTransaction境界が二重所有されない
- [x] Artifact storage／share transactionの正常系、Quota／scope／state／retryの否定系、Cleanup recoveryが同じコード経路で通過する
- [x] 結果の各Moduleが単一の変更理由を持ち、実装ファイル以外に変更がない

## 検証

- [x] `npm run typecheck:repository-remaining`
- [x] `npm run typecheck:control-plane-tests`
- [x] `npm run build:repository-remaining:compiled`
- [x] `npm run build:control-plane-tests:compiled`
- [x] AWOP-09-08 storage／share transaction Integration（PostgreSQLを含む）
- [x] Architecture／file-size check、Lint、`git diff --check`

## 実装メモ

AWOP-10-21のCleanup境界と既存のInput／Mapping Moduleを再利用する。行数ではなく、Storage操作、Cleanup ownership、Lifecycle transition、Audit／Recoveryの変更理由を単位に分離し、公開Facadeから既存利用者を迂回させない。
