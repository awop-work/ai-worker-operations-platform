# AWOP-10-23: Baseline／Analysis実装の残存責務分離

- 状態：DONE
- 優先度：P2
- 見積もり：3人日
- 対応要件：なし（既存Repositoryの保守性整理）
- 対応AC：AWOP-10-20の公開Contractと挙動維持
- 依存：AWOP-10-20、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`control-plane`

## 目的

AWOP-10-20で分離したAnalysis BindingとBaseline Draftの実装に残る入力・Record変換・Map Snapshot・Transaction orchestrationの責務を、公開Facadeと既存の失敗契約を維持したまま、変更理由ごとの内部Moduleへ整理する。

## Write Scope

- `src/control-server/persistence/analysis-binding-repository.ts`
- `src/control-server/persistence/analysis-binding-repository-contract.ts`
- `src/control-server/persistence/analysis-binding-repository-input.ts`
- `src/control-server/persistence/analysis-binding-repository-mapping.ts`
- `src/control-server/persistence/analysis-binding-repository-snapshot.ts`
- `src/control-server/persistence/analysis-binding-repository-store.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/control-server/persistence/baseline-draft-map-persistence.ts`
- `src/control-server/persistence/baseline-draft-map-binding.ts`
- `src/control-server/persistence/baseline-draft-map-snapshot.ts`
- `src/control-server/persistence/baseline-draft-map-projection.ts`
- `src/control-server/persistence/baseline-draft-map-transaction.ts`
- `src/control-server/persistence/baseline-draft-repository-contract.ts`
- `src/control-server/persistence/baseline-draft-repository-errors.ts`
- `src/control-server/persistence/baseline-draft-repository-input.ts`
- `src/control-server/persistence/baseline-draft-repository-mapping.ts`
- `src/control-server/persistence/baseline-draft-repository-store.ts`
- `src/control-server/persistence/baseline-draft-repository-transaction.ts`

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Schema、Migration、Packageは変更しない。既存の公開Import、Factory、Error identity、aliasは維持する。

## 対象

- [x] Analysis BindingとBaseline Draftの入力・Record変換・Snapshot検証・永続化処理を、責務の所有者が明確な内部Moduleへ整理する
- [x] 公開Facadeに残す責務を公開入口とcompositionへ限定し、型・Error・Factory・Data ownerを複製しない
- [x] 既存のProject scope、Version／State conflict、Serializable Transactionの順序と失敗契約を維持する

## 対象外

- API／Schema／Migration／公開Contract／Error code／状態遷移の変更
- Database query、Transaction isolation、Audit、認可、入力検証の仕様変更
- Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした汎用Layer、重複型、不要な互換Facadeの追加

## 受け入れ条件

- [x] 既存のBaseline Draft／Analysis Bindingの公開ImportとFactoryが同じPathから解決する
- [x] Analysis BindingとBaseline DraftのData owner、失敗処理、Transaction境界が内部Module間で二重所有されない
- [x] Baseline Draft lifecycleのUnit／Persistence Integration Testと、Project scope／version／state conflictの否定経路が同じコード経路で通過する
- [x] 結果の各Moduleが単一の変更理由を持ち、実装ファイル以外に変更がない

## 検証

- [x] `npm run typecheck:repository-remaining`
- [x] `npm run typecheck:control-plane-tests`
- [x] `npm run build:repository-remaining:compiled`
- [x] `npm run build:control-plane-tests:compiled`
- [x] AWOP-08-04 focused Unit／Persistence Integration（PostgreSQLを含む）
- [x] 公開Facade import smoke、Architecture／file-size check、Lint、`git diff --check`

## 実装メモ

AWOP-10-20の公開Facadeと既存の内部Moduleを再利用し、処理を機械的な行数で切らず、入力・Snapshot・永続化の所有境界に沿って分離する。新しい公開入口や互換Layerは作らない。
