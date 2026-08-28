# AWOP-09-06-C0: Project／Runner Owner Provider許可Record

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 親チケット：AWOP-09-06
- 依存：AWOP-02-03、AWOP-05-03、AWOP-09-01

## 目的

Project側のProvider／Adapter許可とRunner Owner側のProvider Account利用許可を二つの明示Recordとして保存し、両方が成立した場合だけ実行可能と判定する。

## 対象

- [ ] Project単位のProviderとAdapter許可Recordを定義・保存する
- [ ] Runner Owner単位のProvider Account利用許可Recordを定義・保存する
- [ ] Project、Runner Owner、Provider、Adapter、Accountの対応を検証する
- [ ] 二つの許可のAND条件を判定する
- [ ] どちらか一方がない場合にAI CLI起動を拒否する契約を提供する
- [ ] Provider Account TokenをRecordへ保存しない

## 対象外

- 実行途中の許可失効処理
- Policy VersionのExecution／Audit記録
- Provider CredentialのServer保存、課金管理

## 受け入れ条件

- [ ] ProjectとRunner Ownerの両許可がある場合だけ利用可能になる
- [ ] どちらか一方の許可がない場合はAI CLIを起動できない
- [ ] Provider Account TokenをAPI、DB、Logへ保存しない
- [ ] 複雑なPolicy言語なしで許可状態を判定できる

## 検証

- [ ] 許可組み合わせの表駆動Test
- [ ] Project越境、Owner不一致、未許可Accountの否定Test
- [ ] Credential非記録Test

## 実装メモ

許可は二つの明示RecordとAND条件に限定する。C1がPolicy Version、Audit、途中失効を接続する。
