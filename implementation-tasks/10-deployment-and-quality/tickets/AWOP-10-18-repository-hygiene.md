# AWOP-10-18: Repository構成と保守性の整理

- 状態：BACKLOG
- 優先度：P1
- 見積もり：5人日
- 対応要件：なし（開発運用・Repository衛生）
- 対応AC：なし（正式Ticketの品質整理）
- 依存：AWOP-10-12、AWOP-10-15-P4

## 目的

現行の実行経路に不要な設定・旧Coordination artifactを除き、実行順、Test、Sourceの保守性を根拠付きで整理する。製品の挙動、公開Contract、Security境界は変更しない。

## 対象

- 現行のPackage／CI／Scriptから参照されない一回限りのTypeScript設定と、旧Coordination状態ファイルを整理する
- `EXECUTION_ORDER.md`の肥大した表構造を、Ticketの順序・依存・Gateを失わない形で監査し、必要な構造整理を行う
- 500行・1000行超のSource／Testと、現行Emit設定に入らないTestを要件・実行経路・責務で分類する

## 対象外

- 製品Sourceの挙動、API／Schema／Migration、認証・認可、Runtime安全境界の変更
- 要件対応を確認しないTestの一括削除、Git履歴の書換え、`implementation-tasks/runtime`の削除
- 将来用途だけの抽象化、新規依存Package、外部Service接続、Secret／Credentialの収集

## 受け入れ条件

- [ ] C1〜C3の全子Ticketが受入済みで、各判定にRepository相対PathとValidation Evidenceがある
- [ ] 現行経路に不要な設定・旧状態artifactが、Product Testの実行経路を欠落させずに整理されている
- [ ] `EXECUTION_ORDER.md`の順序、依存、Gate、進捗の正本性を維持した構造整理または不要性の根拠がある
- [ ] 大きなFileと未実行Testについて、削除・分割・現状維持の判断が要件と責務に対応付けられている
- [ ] 製品挙動、公開Contract、Security境界、Migration、外部接続に変更がない

## 検証

- [ ] 子Ticket固有の設定・参照・構造監査
- [ ] 子Ticketの対象Pathに対応するTypecheck／Test／Lintまたは読み取り専用監査
- [ ] 統合SnapshotのRepository-wide回帰と`git diff --check`

## 実装メモ

AWOP-10-12のサイズ検査は検出だけを担当するため、既存Fileをサイズだけで削除・分割しない。現行の共通TypeScript target、正式Ticket、要件、Test実行経路を照合し、判断できないものは別Follow-upへ残す。

## 子チケット

| 子 | 内容 | 人日 | 状態 |
| --- | --- | ---: | --- |
| [AWOP-10-18-C1](./AWOP-10-18-C1-orphan-config-and-state-cleanup.md) | 孤児設定と旧Coordination状態の整理 | 2 | BACKLOG |
| [AWOP-10-18-C2](./AWOP-10-18-C2-execution-order-audit.md) | `EXECUTION_ORDER.md`構造監査 | 1 | BACKLOG |
| [AWOP-10-18-C3](./AWOP-10-18-C3-hygiene-audit.md) | 未実行Testと肥大Moduleの分類監査 | 2 | BACKLOG |

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- Child Task：C1、C2、C3。C1〜C3は同一Group Branch上で非重複Scopeを実行する
