# AWOP-05-03-R1: Keychain Policy設計Gateレビュー

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（レビュー）
- 種別：設計Gateレビュー
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-02-C2、AWOP-05-01-P5、AWOP-13-17

## 目的

AWOP-05-03-D0の開始に必要なKeychain item identity、access policy、Runner Device Credential形式、期限／更新／失効境界の最小推奨値を、受入済みのRunner登録契約とB-06 Revision 1に照らして提示する。

## Write Scope

- `implementation-tasks/summaries/AWOP-05-03-R1/`

新規Summaryを一つだけ作成する。Product Source、Test、Schema、Migration、正式Ticket、Ticket状態、要件、ADR、Decision、Runtimeは変更しない。

## 対象

- [x] AWOP-05-02-C2が受入済みのRunner ID、Owner、Canonical Control Server BindingをD0の信頼済み入力として再確認する
- [x] Keychain `service`／`account`の安定命名、複数Runner／複数Control Serverの分離、itemの一意性を提案する
- [x] User LaunchAgentのbackground動作とfail-closedを両立する最小Keychain access policyを提案する
- [x] CredentialのOpaque形式、entropy、安全な表示／非開示結果、Runner／Owner／OriginとのBindingを提案する
- [x] expiry、renewal、revocation、restore generation不一致、Runner削除／権限喪失の所有者とD0／D1／D2境界を分ける
- [x] Keychain locked／missing／denied／malformedの安定Reasonと、Credential、OS Error詳細、絶対Pathを出さない結果面を提案する
- [x] D0をREADYにするのに必要な承認項目と、D1以降へ残す項目を分ける

## 対象外

- 実Keychain操作、Security CLI、Credentialの生成／取得／保存
- Product実装、Package追加、Native bridge、LaunchAgent、Transport／Session、外部Service接続
- Code Signing Private Keyの読取り、保存、移動、表示
- 要件、ADR、Decision、正式Ticketへの推奨値の無承認反映

## 受け入れ条件

- [x] 各推奨値に正本／受入済み契約のRepository相対Pathと採用理由がある
- [x] Keychain item identityがRunner ID、Owner、Canonical Originの混同を拒否し、Client値を認証根拠にしない
- [x] background access、User scope、locked／denied時の安全停止を両立するPolicyである
- [x] Credential形式とlifecycle境界が、平文のConfig／DB／Log／Error／Audit保存を要求しない
- [x] D0に固定する項目、D1／D2の責務、実macOSのD3 Gateが混同していない
- [x] 未承認値を成立済みと扱わず、Ownerの承認待ちを明示する

## 検証

- [x] `rg`による要件、B-06、ADR 0003／0007、AWOP-05-02-C2、AWOP-05-03分解Summaryの照合
- [x] Summaryが1件だけで、Secret、Credential、Key material、ローカル絶対Pathを含まないことの確認
- [x] `git diff --check`
- [x] `git diff --name-only`でWrite Scope外の変更がないことを確認

## 実装メモ

変更禁止のreviewとして実行する。macOS Keychainに接続せず、推奨値と未確定値を明確に分ける。実Keychainと実CredentialはD1／D3の別Gateまで扱わない。
