# AWOP-05-01-P3: egress制御と宛先分離

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 親チケット：AWOP-05-01
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.4〜16.3
- 対応AC：AC-10、AC-21、20.1共通安全確認
- 依存：AWOP-13-04

## 目的

AI Provider通信とRepository由来Commandの通信許可を別の規則で適用し、許可外宛先を既定拒否できるか実macOSで確認する。

## 対象

- [x] IPv4、IPv6、DNS、localhost、LAN、link-localの既定拒否方式を比較する
- [x] AI Provider通信とRepository由来Commandのallowlistを分離する試験を作る
- [x] 許可先、未許可先、名前解決、IPv4/IPv6の接続結果を記録する
- [x] Proxy環境変数やDNS設定だけに依存しない制御可否を確認する

## 対象外

- Provider Accountの認証情報保存
- ProductionのNetwork Gatewayや外部Proxy導入
- 外部サービスへの実データ送信

## 受け入れ条件

- [x] Repository由来Commandが許可外の外部宛先、localhost、LAN、link-localへ接続できない
- [x] AI Provider通信とRepository Commandの許可規則を別々に検査できる
- [x] 制御できない環境を受領不可またはRelease blockerとして判定できる
- [x] 試験は合成宛先と無害な接続結果だけを扱い、Credentialや利用者データを送信しない

## 検証

- [x] Unit Test：宛先allowlistと既定拒否判定
- [x] Integration Test：実macOS上のIPv4/IPv6/DNS接続制御
- [x] 否定系：localhost、LAN、link-local、未許可Provider、Repository Commandの宛先

## 実装メモ

AWOP-13-04のProvider／Repository allowlist分離の結果を引き継ぐ。Proxy環境変数、DNS設定、アプリケーション側の自己申告だけを成功根拠にしない。

## Coordinator Review

`w2-awop-05-01-p3-egress-control`の実差分、Summary、Unit／Integration Testを確認した。Coordinator側でもUnit Test 7件Pass・1件macOS条件Skip、Integration Test 1件Pass、Spikeの`PASS_WITH_BLOCKERS`、Lint、`git diff --check`を再実行した。Provider／Repositoryのchannel分離、既定deny、DNS非依存のpre-connect判定、外部接続0を確認した一方、IPv4／IPv6 loopbackの許可先bindはホスト実行ポリシーにより成立せず`RELEASE_BLOCKER`となった。制御不能環境を成功扱いにせず記録できているためP3を`DONE`とし、許可先実接続のBlockerはP5のADRとAWOP-05-08へ引き継ぐ。

R1でRepository engine適合のNode.js 24.18.0／npm 11.16.0によるBuild、Typecheck、対象Unit／Integration Test、Egress Spikeを再確認した。channel分離、既定deny、接続前判定は`PASS`、IPv4／IPv6 loopback許可先bindは現行host実行ポリシーにより`PASS_WITH_BLOCKERS`／`RELEASE_BLOCKER`のままであり、実Provider、実Repository、OS-level egress方式の受入へ昇格させない。
