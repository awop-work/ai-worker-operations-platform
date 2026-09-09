# @awop/protocol

AWOPのBrowser / Control Plane / Local Runner間で交換する通信契約を所有するnpm workspace Packageです。

このPackageはRuntime Serviceではありません。HTTP / WSS endpoint、DB、Prisma、File System、Keychain、Process起動、AI CLI実行を所有しません。

## 所有するもの

- 共通IDとVersion付きEnvelope
- Operation IdentityとReplay判定契約
- Health DTO
- Internal APIのRequest / Response / Error契約
- Runner登録・Availability projection
- Pairing入力契約
- Runner transportのWire / Session DTO
- Map Change Set DraftのWire DTO

## 依存規則

`src/awop-protocol`からWeb、Control Plane、Local Runner、`src/shared`へ依存してはいけません。Package自身の`package.json`と`tsconfig.json`で独立してBuildできる状態を維持します。

Cross-boundary通信契約の定義元は`@awop/protocol`です。Web Entry、Control Plane、Local Runnerを含むconsumerは`@awop/protocol/*`の公開subpathを参照し、Repository内部Pathや互換re-exportを利用しません。旧Pathを維持するためだけの中継Fileは作成しません。

monorepo内の型検査ではtsconfigのpathsで`@awop/protocol`をこのPackageのSourceへ解決し、Runner Package単体ではBuild済みPackage成果物へ解決します。これによりbranded型の定義を一つに保ったまま、Runnerを別Repositoryへ移動できます。

Repository rootではnpm workspaceとして利用します。物理Repository分割後はこのPackageを独立Versionで配布し、`awop-runner`は公開済みVersionへ依存します。Package VersionとWire Schema Versionは別概念として管理します。
