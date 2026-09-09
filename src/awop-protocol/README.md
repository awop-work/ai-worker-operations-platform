# @awop/protocol

AWOPのBrowser / Control Plane / Local Runner間で交換する通信契約を所有する、Repository内の独立Package境界です。

このPackageはRuntime Serviceではありません。HTTP / WSS endpoint、DB、Prisma、File System、Keychain、Process起動、AI CLI実行を所有しません。

## 所有するもの

- 共通IDとVersion付きEnvelope
- Internal APIのRequest / Response / Error契約
- Runner登録・Availability projection
- Pairing入力契約
- Runner transportのWire / Session DTO
- Map Change Set DraftのWire DTO

## 依存規則

`src/awop-protocol` からWeb、Control Plane、Local Runner、`src/shared`へ依存してはいけません。Protocol自身のSourceだけで独立して型検査・Buildできる状態を維持します。

Cross-boundary通信契約の定義元は`src/awop-protocol`です。Web、Control Plane、Local Runner、`src/shared`の利用側は互換re-exportを挟まず、必要な契約を`src/awop-protocol`から直接参照します。旧Pathを維持するためだけの中継Fileは作成しません。

物理Repository分割時は、このDirectoryを `awop-protocol` Repositoryへ移し、Version付きPackageとして配布します。
