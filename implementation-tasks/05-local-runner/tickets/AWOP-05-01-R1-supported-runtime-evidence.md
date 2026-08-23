# AWOP-05-01-R1: P1／P3対応runtimeと許可先接続の再検証

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（受入Evidence支援。P1／P3本体の工数とは別管理）
- 種別：読み取り専用の追補Evidence Task
- 親チケット：AWOP-05-01
- 対象Ticket：AWOP-05-01-P1、AWOP-05-01-P3
- 依存：AWOP-05-01-P1、AWOP-05-01-P3、AWOP-05-01-P5、AWOP-10-14

## 目的

ADR-0003で未確認として残っているP1／P3の対応Node.js runtime Evidenceを、既存のSpikeとTestだけで再確認する。P3は、許可先の合成接続が実行環境で成立するかを確認し、ホストポリシーで成立しない場合はRelease blockerとして記録する。

## 受け入れ条件

- [x] `package.json`のNode.js `>=24.14.0 <25`、npm `>=11.9.0 <12`を満たす既存runtimeを確認する。利用できない場合は、Node.js 22系で再試行せず`BLOCKED`として記録する
- [x] 対応runtimeが利用できる場合、既存P1のBuild、Typecheck、Unit／Integration Test、Process Group Spikeを実行し、runtime、macOS、権限、判定をSummaryへ記録する
- [x] 対応runtimeが利用できる場合、既存P3のUnit／Integration Test、Egress Spikeを実行し、Provider／Repository channel分離、既定拒否、合成許可先接続の結果を記録する
- [x] 許可先のbindまたは接続がホスト実行ポリシーで成立しない場合、成功に変換せず`PASS_WITH_BLOCKERS`または`RELEASE_BLOCKER`として理由と必要環境を記録する
- [x] 実Provider、実Repository、外部DNS、外部Network、Credential、Token、利用者データへ接続せず、Source、Test、正式Ticket、ADR、README、`EXECUTION_ORDER.md`を変更しない

## 対象外

- P1／P3の実装変更、正式状態の独断変更
- P2のOS Credential境界Probe。P2はE1で確定した署名済み隔離環境の準備待ちとする
- Production Runner、Network Gateway、Code Signing、macOS隔離環境の作成

## 検証

- `node --version`、`npm --version`、`package.json`のengine条件
- 対応runtimeがある場合：`npm run build:spikes`
- 対応runtimeがある場合：`npm run typecheck:spikes`
- 対応runtimeがある場合：`npm run spike:awop-05-01-process-control`
- 対応runtimeがある場合：`npm run spike:awop-05-01-egress-control`
- 対応runtimeがある場合：既存P1／P3の対象Unit／Integration Test
- `git diff --check`

## Worker制約

このTaskは`verify`専用とし、既存runtimeだけを使う。Package install、Network接続、Docker、OS設定変更、署名・entitlement変更、外部Service接続、Credential参照、Branch切替、Commit、Pushを行わない。WorkerはRepository相対Path、実行runtime、Validation、未確認範囲、次のActionをSummaryへ残し、Secret、Credential、Token、Raw Log、絶対Path、完全なDiffを記載しない。

## Coordinator Review

Report、Summary、実際の差分、P1／P3の受け入れ条件、ADR-0003をCoordinatorが確認した。Node.js 24.18.0／npm 11.16.0でP1／P3のBuild、Typecheck、対象Test、Spikeを再実行し、P1は`PASS`、P3はcore判定`PASS`および許可先bindの`PASS_WITH_BLOCKERS`／`RELEASE_BLOCKER`を確認した。Reportの変更Pathは空で、Summary以外のRepository変更はなかったためR1を`DONE`として受入する。P3の許可先実接続、P2のOS Credential境界、別macOS版・別権限、Production Capacity、B-06／B-08は未確認のため、Production Runnerの`ENABLED`およびRelease解除には用いない。
