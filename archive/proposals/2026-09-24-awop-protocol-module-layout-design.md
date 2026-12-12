# AWOP Protocol Module Layout Design

## 1. 目的

`awop-protocol` の契約Sourceを、既に定義されている `common`、`browser-api`、`runner-api` の責務境界に配置する。packageの公開API、wire contract、validatorの動作、互換Versionは変更しない。

## 2. 根拠

- `awop-protocol/AGENTS.md`
  - 公開境界は `@awop/protocol/common`、`browser-api`、`runner-api`。
  - legacy subpath exportは移行契約を確認せず削除しない。
- `awop-protocol/README.md`
  - Commonは共有Identifier、Envelope、operation identity、healthを所有する。
  - Browser APIとRunner APIは異なる互換性境界を持つ。
  - `internal-api-contract` は共通Envelope実装で、両API entrypointから公開する。
- `decisions/0008-decoupled-application-and-repository-boundaries.md`
  - Protocol SourceはRuntime Repositoryから独立し、共有契約を所有する。
- `detailed-design/architecture/system-architecture.md`
  - Runtime Repositoryは契約を `awop-protocol` から利用し、ProtocolからRuntimeへの依存は作らない。

## 3. 現状

契約Sourceの大半はpackage直下にあり、`common/`、`browser-api/`、`runner-api/` は主に公開barrelとして使われている。`package.json` は `common`／`browser-api`／`runner-api` に加え、個別契約のlegacy subpath exportも公開している。

## 4. 採用する配置

既存の3境界DirectoryへSourceを移し、rootにはpackage rootのfacadeである `index.ts` を残す。

```text
common/
├── contracts.ts
├── health.ts
├── internal-api-contract.ts
├── operation-identity.ts
└── index.ts

browser-api/
└── index.ts

runner-api/
├── map-change-set-draft-contract.ts
├── pairing-client.ts
├── runner-protocol-contract.ts
├── runner-transport-contract.ts
├── remote-cancel-post-revert-confirmation.ts
├── remote-cancel-transport.ts
└── index.ts

index.ts
```

`internal-api-contract.ts` はBrowser APIとRunner APIの双方で使う実装として `common/` に置く。既存どおり `browser-api` と `runner-api` から再exportし、`common/index.ts` の公開surfaceには加えない。Runner固有契約はRunner API entrypointから公開する。

移動後の内部importは新しい配置へ更新し、依存方向を `browser-api`／`runner-api` から `common` へ保つ。Runtime Repository間の依存や新しい共有依存は追加しない。

## 5. 公開互換性

- `@awop/protocol/common`、`@awop/protocol/browser-api`、`@awop/protocol/runner-api` のspecifierと公開symbolを維持する。
- `package.json` の既存legacy subpath export名を維持し、TypeScript declarationとJavaScriptの参照先を移動後のSourceに対応する `dist` pathへ変更する。
- package rootの `index.ts` は従来のroot exportを維持するfacadeとする。
- Consumer Repositoryのimport変更、schema変更、validator変更、Browser／Runner／package Version変更は行わない。

## 6. 受入条件

1. 契約Sourceが責務境界Directoryに配置され、rootに契約実装が残らない。
2. Commonの公開exportに `internal-api-contract` を追加せず、Browser／Runner双方の現行exportを保つ。
3. 既存のpackage rootとlegacy subpath importが解決できる。
4. 型検査、Protocol test、package dry-run、`git diff --check` が成功する。
5. wire representationと既存contract versionに差分がない。

## 7. 検証

`awop-protocol/AGENTS.md` と `package.json` に従い、変更後に次を実行する。

```text
npm run typecheck
npm test
npm pack --dry-run
git diff --check
```

既存のboundary entrypoint testと個別契約testを通し、build済みpackageの公開exportと配布ファイルを確認する。

## 8. 対象外

- Browser API、Runner API、wire schemaの仕様変更
- API互換Versionまたはpackage Versionの更新
- `src/` 階層や追加subsystem／crateの導入
- Runtime Repository、dependency、build toolの変更
- 不要な契約分割やvalidatorの振る舞い変更
