# AWOP-05-01-P2-E2: Node.js 24系でのsandbox再検証

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（受入Evidence支援。P2本体の工数とは別管理）
- 種別：読み取り専用の追補Evidence Task
- 親チケット：AWOP-05-01-P2
- 依存：AWOP-05-01-P2-E1、AWOP-05-01-R1

## 目的

E1でNode.js 22.12.0／npm 10.9.0が選択されていたことを確認したため、このPCに既に存在するRepository対応Node.js 24.18.0／npm 11.16.0を明示選択して、既存のSynthetic OS Credential sandbox Probeが同じ結果になるかを切り分ける。新しい隔離方式や製品実装は追加しない。

## 受け入れ条件

- [x] `NODENV_VERSION=24.18.0`でNode.js `>=24.14.0 <25`、npm `>=11.9.0 <12`を満たすことを確認する
- [x] 対応runtimeを明示した既存P2のBuild、Typecheck、対象Unit／Integration Test、File Isolation Spikeを実行する
- [x] Synthetic Keychain相当File、Git credential helper／store相当Fixture、Synthetic SSH Endpointだけを使用し、4つのsandbox判定を`PASS`または`RELEASE_BLOCKER`として記録する。実Credential、既定Keychain、既存SSH agent、利用者Git設定へ接続しない
- [x] sandbox適用、Synthetic UNIX Endpoint、Node実行ファイル署名など現PCの制約が残る場合は、成功扱いにせず具体的な不足条件をSummaryへ記録する
- [x] Source、Test、正式Ticket、ADR、README、`EXECUTION_ORDER.md`を変更せず、Summary以外の差分を作らない

## 対象外

- `sandbox-exec`のProduction採用、署名、entitlement、notarization、OS設定変更
- 実Credential値、既定Keychain、利用者SSH agent、Git credential helper／store、外部Network
- Node.jsのInstall、Package install、Docker、外部Service接続

## 検証

- `NODENV_VERSION=24.18.0 node --version`、`NODENV_VERSION=24.18.0 npm --version`
- `NODENV_VERSION=24.18.0 npm run build:spikes`
- `NODENV_VERSION=24.18.0 npm run typecheck:spikes`
- `NODENV_VERSION=24.18.0 npm run spike:awop-05-01-file-isolation`
- 対象P2 Unit／Integration Test
- `git diff --check`

## Worker制約

このTaskは`verify`専用とし、Repository対応runtimeを既存のnodenvから明示選択する。Workerは既存Source、Test、正式Ticket、ADR、README、`EXECUTION_ORDER.md`を変更せず、Branch切替、Commit、Pushを行わない。SummaryにはRepository相対Path、runtime、Validation、判定、未確認範囲、次のActionだけを記録し、Secret、Credential、Token、Raw Log、絶対Path、完全なDiffを記載しない。

## Coordinator Review

Report、Summary、実際の差分、P2の受け入れ条件を確認した。Node.js 24.18.0／npm 11.16.0でBuild、Typecheck、対象11 Test、File Isolation Spikeを実行し、Path／Environmentは`PASS`、4つのSynthetic OS Credential境界とmacOS Credential store境界は`RELEASE_BLOCKER`となった。Reportの変更Pathは空で、Summary以外の変更はなかったためE2を`DONE`として受入する。Node.js 24系でもsandbox適用、Synthetic UNIX Endpoint、署名済みHostは成立しないため、P2は`BLOCKED`／`RELEASE_BLOCKER`のままとし、同じ現ホスト条件のProbeを重複Dispatchしない。
