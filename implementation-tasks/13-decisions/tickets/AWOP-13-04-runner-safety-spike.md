# AWOP-13-04: Runner安全境界の技術スパイク

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/05-local-runner.md` 8.1〜8.7、`requirements/09-interface-and-artifacts.md` 15.4〜16.3、`requirements/13-decisions.md` B-06
- 対応AC：AC-10、AC-17、AC-21、20.1
- 依存：AWOP-13-01

## 目的

macOS Runnerで必要なprocess、filesystem、credential、egress境界を、製品実装前に最小構成で実現できるか確かめる。

## 対象

- [x] 信頼済みRepositoryだけを専用Worktreeで実行する方法を検証する
- [x] process停止、資源上限、許可先egressの制御可否と失敗動作を検証する
- [x] Keychain保存、LaunchAgent、配布署名の制約を整理する
- [x] 採用方式、非採用方式、残るRisk、領域05への引き継ぎを記録する

## 対象外

- 本番用Runnerの完成
- OS保護を代替する独自Sandboxの開発
- 承認されていない配布経路の採用

## 受け入れ条件

- [x] 仕様上の安全境界ごとに、実現可能性と制約が確認できる
- [x] 制御できない境界は安全停止またはRelease blockerとして記録される
- [x] 領域05の実装方式を一つに絞れる根拠がある

## 検証

- [x] 実Mac上の限定的な検証
- [x] 許可外Path、Repository、egress、資源超過の否定試験
- [x] Spike生成物にSecretと利用者データがないことの確認

## 実装メモ

検証用コードは使い捨てを前提とし、Reviewなしで製品コードへ移さない。外部サービス接続は別途承認がある場合だけ行う。
