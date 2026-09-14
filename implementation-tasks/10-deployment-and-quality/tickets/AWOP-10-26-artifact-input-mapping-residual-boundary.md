# AWOP-10-26: Artifact入力／Mappingの残存責務分離

- 状態：DONE
- 優先度：P2
- 見積もり：2人日
- 対応要件：なし（既存Repositoryの保守性整理）
- 対応AC：AWOP-10-21の公開Contractと挙動維持
- 依存：AWOP-10-21、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`control-plane`

## 目的

AWOP-10-21で分離したArtifact Repositoryの入力ParserとRecord／暗号化Mappingに残る複数の変更理由を、公開Importと既存の失敗・暗号化契約を維持したまま整理する。

## Write Scope

- `src/control-server/persistence/artifact-repository-input.ts`
- `src/control-server/persistence/artifact-repository-mapping.ts`
- `src/control-server/persistence/artifact-repository-input-contract.ts`
- `src/control-server/persistence/artifact-repository-input-validation.ts`
- `src/control-server/persistence/artifact-repository-mapping-contract.ts`
- `src/control-server/persistence/artifact-repository-mapping-crypto.ts`
- `src/control-server/persistence/artifact-repository-mapping-record.ts`

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Schema、Migration、Packageは変更しない。既存のArtifact Repositoryからの公開Import、Factory、Error identity、暗号化定数とRecord変換結果は維持する。

## 対象

- [ ] Artifact入力のfield／kind／lifecycle／retention検証を変更理由ごとの内部Moduleへ整理する
- [ ] Artifact Record／Cleanup Recordのselect・変換と暗号化／復号を別のData ownerへ整理する
- [ ] 既存Facadeから解決される公開型・定数・Parser／Mapping Factoryを維持し、入力値・body bytes・keyを結果やErrorへ漏らさない

## 対象外

- API／Schema／Migration／公開Contract／Error code／Artifact状態遷移の変更
- Quota、Retention、暗号化アルゴリズム、IV／Tag長、外部Volumeの仕様変更
- Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした汎用Layer、重複型、不要な互換Facadeの追加

## 受け入れ条件

- [ ] 既存 `artifact-repository-input.ts` と `artifact-repository-mapping.ts` の公開Import／Factoryが同じPathから解決する
- [ ] Parser、Record Mapping、暗号化／復号のData ownerと失敗境界が二重所有されない
- [ ] body digest、size／scope／lifecycle／retentionの正常系・否定系と暗号化key分離の既存Testが同じ結果を返す
- [ ] 結果の各Moduleが単一の変更理由を持ち、実装ファイル以外に変更がない

## 検証

- [ ] `npm run typecheck:repository-remaining`
- [ ] `npm run typecheck:control-plane-tests`
- [ ] `npm run build:repository-remaining:compiled`
- [ ] `npm run build:control-plane-tests:compiled`
- [ ] Artifact入力／Mappingの既存Unit Testと公開Import smoke
- [ ] Architecture／file-size check、Lint、`git diff --check`

## 実装メモ

AWOP-10-21とAWOP-10-24の公開Facade／Lifecycle Moduleを再利用する。ParserとMappingの全関数を機械的に分割せず、入力境界、永続Record変換、暗号化境界の変更理由に沿って分離する。
