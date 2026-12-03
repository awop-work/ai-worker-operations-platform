# Runner CI依存準備の新Evidence

## 実測調査

Node.js24.22.1／npm11.19.1の実npmを使う局所FixtureをTypeScriptで実装し、Fixtureと検証Toolを型検査した。外部Serviceへ接続せず、使い捨てのloopback tarball serverと専用cacheだけを使用した。

- Cold Installはtarballを1回取得し、postinstallで宣言を生成。
- Serverを停止したWarmのoffline npm ciが成功。取得回数は増えず、stale node_modulesを除去しpostinstallを再実行。
- lockfileから必要packageを除くとEUSAGEで拒否。
- cacheのtarballを破損させるとofflineでENOTCACHEDを返し、破損packageを受理しない。

これはregistry tarballのcache境界の検証である。Git依存のSRIや実Protocolのprepare、Hosted CIの短縮率、正式Releaseを同じ成功として扱わない。

## 固定Protocolとの一致

Runner／Webのhidden lock記録は旧862ba4eを参照していた。固定4d3c33fを既存依存でローカル再Buildした結果、Runner／Web／Control Planeの実行用64ファイルとpackage.jsonは全てbyte一致。現在の実行入口は固定Protocolと一致する。余分な旧Sourceと古いhidden lockは変更していない。過去実行時の全node_modulesハッシュは未記録であり、現在の一致と履歴の記録範囲を区別する。

## 具体的なCI不備

固定ProtocolにReleaseの確認対象dist/contracts.d.tsとdist/operation-identity.d.tsは存在しない。公開exportと実生成物はdist/common/contracts.d.ts、dist/common/operation-identity.d.tsである。旧guardでは依存準備後に停止することを確認し、C1の依存準備修正へ正しい2パスの確認を含めた。guard自体と署名・公証・配布物のGateは維持する。

## 計画と状態

C1を単一Step削除から、通常／Releaseの依存cache・クリーンInstall・有効な固定Protocol宣言確認・削減Compiler実測を扱う成果へ改訂。過去の受入保留は履歴に保持。親へC1の割当要求と、残るHosted／Release全体比較・最終統合の責任を明記した。

分解とリスクのJev評価は通過。網羅性は許可された範囲でCoordinatorが元要求と全4条件を照合・確認した。推論強度の確信度だけが割当を止めており、利用者が共通基盤の停止条件の調査・修正も今回のScopeへ追加した。Jev値を書き換えたり、他のGateを通過扱いにしたりしていない。
