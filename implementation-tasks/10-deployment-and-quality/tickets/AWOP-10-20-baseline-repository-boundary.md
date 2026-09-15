# AWOP-10-20: Baseline／Analysis Binding Repository境界整理

- 状態：DONE
- 優先度：P2
- 見積もり：2人日
- 対応要件：なし（既存Repositoryの保守性整理）
- 対応AC：該当なし（既存Contractと挙動を維持する構造改善）
- 依存：AWOP-08-04-R4、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`control-plane`

## 目的

`awop-control-plane`の`baseline-draft-repository.ts`に同居するAnalysis Binding RepositoryとBaseline Draft Repositoryを、既存の公開Facade・Import経路・Transaction不変条件を維持したまま、変更理由ごとの実装Moduleへ整理する。

## Write Scope

- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/control-server/persistence/analysis-binding-repository.ts`（必要な新規内部Module）

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Schema、Migration、Packageは変更しない。既存の`baseline-draft-repository.ts`から解決される公開型・Factory・aliasは維持する。

## 対象

- [x] Analysis Binding固有の型・検証・Repository実装とBaseline Draft固有の型・検証・Repository実装を責務に沿って分離する
- [x] 既存Callerが同じ公開PathからFactory・型・aliasを解決できるFacade／re-export境界を維持する
- [x] Binding取得、Baseline作成・編集・Submit・Confirm、MapVersion／Audit、Project scope、Serializable Transactionの順序と失敗契約を維持する

## 対象外

- API／Schema／Migration／公開Contract／Error code／状態遷移の変更
- Database query、Transaction isolation、Audit、認可、入力検証の仕様変更
- Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした追加Layer、汎用Context、重複型、不要な互換Facade

## 受け入れ条件

- [x] 既存のBaseline Draft／Analysis Bindingの公開ImportとFactoryが破壊的変更なく解決する
- [x] Baseline DraftとAnalysis BindingのData owner、失敗処理、Transaction境界が新Module間で二重所有されない
- [x] `AWOP-08-04`の既存Unit／Integration Testが同じコード経路で通過する
- [x] 変更PathがWrite Scope内の実装ファイルだけである

## 検証

- [x] `npm run typecheck:repository-remaining`または対象Sourceを含む所有RepositoryのTypeScript typecheck
- [x] `npm run build:repository-remaining:compiled`または対象Sourceを含む所有Repositoryの同等TypeScript build
- [x] `npm run typecheck:control-plane-tests`
- [x] Baseline Draft lifecycle Unit／Persistence Integration Test
- [x] 公開Facadeのimport smoke、Project scope／version／state conflictの否定経路
- [x] `git diff --check`

## 実装メモ

行数削減ではなく、二つの公開Repositoryの変更理由とData ownershipを分離する。既存Facadeを残す場合も、型・Error・Factoryを複製せず、必要最小限のre-exportにする。
