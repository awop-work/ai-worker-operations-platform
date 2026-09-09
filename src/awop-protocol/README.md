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

既存Importの段階移行用re-exportは `src/shared/contracts.ts` と `src/shared/internal-api-contract.ts` に限定します。Runner登録・Availability、Pairingなど移行済みの契約はApplicationから `src/awop-protocol` を直接参照します。新規のCross-boundary通信契約は `src/awop-protocol` を定義元とします。

物理Repository分割時は、このDirectoryを `awop-protocol` Repositoryへ移し、Version付きPackageとして配布します。
