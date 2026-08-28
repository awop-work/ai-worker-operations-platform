# AWOP-09-06-C1: Policy Version・途中失効・Audit結合

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 親チケット：AWOP-09-06
- 依存：AWOP-09-06-C0、AWOP-13-06 Action Matrix

## 目的

C0の二重許可判定をExecutionへ固定し、Policy VersionをAuditへ記録して実行途中の許可失効をAWOP-13-06 Action Matrixどおりに扱う。

## 対象

- [ ] 実行開始時の二重許可結果とPolicy Versionを固定する
- [ ] Policy VersionをExecutionとAuditへ記録する
- [ ] Project側またはRunner Owner側の許可失効を検出する
- [ ] 実行途中失効をAWOP-13-06 Action Matrixへ接続する
- [ ] 失効後の新規AI CLI起動を拒否する
- [ ] Provider Account TokenをAPI、DB、Log、Auditへ送信しない

## 対象外

- Provider CredentialのServer保存
- Providerごとの課金管理
- 独自の失効State Machine

## 受け入れ条件

- [ ] ExecutionとAuditから使用したPolicy Versionを追跡できる
- [ ] 実行途中の許可失効をAction Matrixどおりに扱う
- [ ] 失効後に新規AI CLIを起動できない
- [ ] Provider Account TokenをAPI、DB、Log、Auditへ送信しない

## 検証

- [ ] 途中失効のIntegration Test
- [ ] Policy Version／Audit契約Test
- [ ] Credential非記録Test

## 実装メモ

途中失効の挙動をこの領域で独自決定せず、AWOP-13-06のAction Matrixを正本として参照する。
