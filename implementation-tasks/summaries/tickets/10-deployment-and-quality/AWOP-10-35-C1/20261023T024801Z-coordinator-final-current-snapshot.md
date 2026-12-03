# Runner CI最終Snapshotの確認

## 完了した局所成果

通常CIとReleaseのnpm tarball cacheを同じRunner固有のpersistent tool cacheへ揃え、毎回のcache削除を除去した。npm ciがnode_modulesをクリーンに再生成する責任を維持する。Releaseの宣言guard2件は、固定Protocolの公開exportに一致するdist/common/へ修正した。通常CIの重複production noEmit削除も含め、既存のNode更新と他の406ファイルは保持した。

現在Source SHA-256: ee9e8327bea0d738a52218c301cfb6d46cd960203ca87d3c8940e7982b568685。
依存402ファイルのSnapshot SHA-256: dd1156512a79608c55ee7fc1e009437c59b829755ae253af4c66ca96960407a1。検証の前後で件数とHashが一致。

## 実行結果

Node.js24.22.1、既存の固定依存、生成物のない使い捨てSourceコピーで確認した。

| 工程 | 結果 | wall秒 |
| --- | --- | ---: |
| Test compile | 成功 | 8.019 |
| Unit | 946件中945pass、既存の任意の署名App Fixture1件skip、0fail／cancel | 45.409 |
| 専用C2 | 1pass、0fail／skip／cancel／todo、既存TAPguard成功 | 0.197 |
| Integration | 243pass、0fail／skip／cancel／todo、既存guard成功 | 193.765 |
| production／Native Build | 成功 | 13.351 |
| 実未署名bundle | 成功 | 13.588 |
| 実未署名配布物検証 | 成功 | 2.089 |
| 実未署名DMG検証 | 成功 | 3.881 |

削減対象production noEmitは、同じNode／Source／依存で成功し、wall5.58秒・user9.31秒・system0.37秒。成功JobからこのCompiler1回を除く。Hosted全体やcache効果の短縮率へ換算しない。

## 依存準備の検証

[cache・固定Protocolの調査記録](./20261023T015014Z-coordinator-cache-and-protocol-evidence.md)の局所npm Fixtureは型検査後に実行済み。coldのtarball取得は1回、server停止後のwarm offline Installが成功し、stale node_modulesを除去してlifecycleを実行。不足lockはEUSAGE、破損cacheはofflineでENOTCACHEDを返した。これらは実npmの結果であり、Workerのsandboxでlisten EPERMとなった未実行結果とは区別する。

固定Protocol4d3c33fのローカルBuildと、3 Consumerの実行用64ファイル＋package定義のbyte一致を確認済み。Releaseの旧top-level宣言は固定Buildに存在せず、修正したcommon宣言は存在する。Git依存のSRI／実Git prepareをregistry Fixtureで証明したとは扱わない。

## 独立レビューと受入への対応

[独立レビュー](../../../2026-10/23/20261023T022434Z-runner-ci-final-review-20261023-slot-2-attempt-01.md)はcompleteで、今回の差分にactionableな不具合なし。Source正規化で旧検証Snapshotへ戻ることと、他406ファイルの保持も独立確認された。レビュー後に製品Source／Workflow／依存を変更していない。

- 依存準備：persistent cache、clean npm ci、script・pin・SSH／always cleanup、有効なRelease宣言確認を保持。
- 通常／Release Gate：production／Native、別Test emit、Unit／C2／Integration、未署名bundle／DMG、ReleaseのHost／Environment／version／checksum／署名公証の定義と順序を保持。
- cacheの局所動作：上記の実npm正例・否定例が揃う。
- 最終Snapshot：今回のSource・依存Hashと実行結果、削減Compiler計測、独立レビュー、diff checkを対応付けた。成功済みの同じSnapshotの再実行は不要。

## 残る親のGate

Hosted CI・実際の固定Protocol再Install、実Runner全体負荷とcache効果の比較、署名公証・正式Releaseの成功は未確認。親AWOP-10-35の0／1-D／5へ残る。この局所成果だけで親を完了にしない。過去のIntegration失敗や、過去実行時の全依存Hashが未記録だったことも履歴から消していない。
