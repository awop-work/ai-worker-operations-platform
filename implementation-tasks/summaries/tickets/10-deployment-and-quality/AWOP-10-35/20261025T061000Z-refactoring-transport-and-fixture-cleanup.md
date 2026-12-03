# AWOP-10-35 通信処理の確認とDB fixtureの削除漏れ

全体のリファクタリングは未完了。以下の局所確認を、残るclass・constructor／prototype模倣、判断の整理、最終横断検証の完了とは扱わない。

## 確認した変更と検証

| 対象 | 結果 | 残る範囲 |
| --- | --- | --- |
| C1のArtifact正常入力 | 古い添付形式を、許可されたVALIDATION／application/jsonへ変更。4行以外の全文一致と671点の型検査入力を確認 | 全体回帰は別途 |
| C6のResponse本文 | 非空BufferをUint8Arrayへコピー。本文1式以外の全文一致、空／文字列／binaryの実Response比較、20 emitを照合 | 実Runner・VMを使うC6全体は未実行 |
| Pairing交換処理 | constructor／prototype模倣を局所factoryへ移行。5 method本体、6利用元の逆変換、677入力と元／修正後各20 Unit、getter・receiver traceを照合 | C6を含む最終統合Gateは別途 |
| 現在の通信処理 | C6を明示的に含めた実際の両型検査設定が成功。Control Plane tests設定は375 root／1144 Source、repository remaining設定は94 root／748 Source。各入力版を保存 | 最終全体回帰は別途 |
| C1・C3・Pairing実DB | 同一の1303ファイルsnapshotで、C1、C3、Pairing Code、Runner認証、登録・削除の5対象、計9件成功。失敗・skipなし。5つの所有コンテナを削除 | 実ブラウザ・Native・Releaseの証拠ではない |
| Runner実行slot fixture | class2件を局所factoryへ。2366点の封印データ、周辺全文逆変換、実設定の意味的一致、元／修正後各7件成功を照合 | 後続変更を含む全体回帰は別途 |
| Runner Finalizer Error | native Error factoryと発行object guardへ。ownerの正確な変更範囲、元8件・既存assertionを保った修正後8件・追加ケース込み11件の成功を保存済みHost出力で確認 | 実Git・Native・全体Integrationは別途 |
| Web CdpClient | 局所接続関数とclosureへ。周辺全文、Source・emit・設定版、元／修正後各123 traceの一致を照合 | 実Chrome／preview smokeは未実行 |

同じ成功済み局所テストは繰り返さず、保存済みの実行出力とSource・emit・入力の対応を確認した。Runner ingress fixtureのclass2件も実装報告を受領し、元／修正後各18件成功との報告がある。Coordinatorによる差分・封印証拠の確認は続行中。

## DB後片付けの不足

予約状態の整理を含む実DB確認では、R6は6件中5件、R7は3件中2件が、Project削除時の設定テーブル外部キー制約で失敗した。例外はfinallyの後片付けで発生しており、主処理のassertionが成功したとは判断していない。同時に実行したArtifact storage／share／Project隔離の30件は成功した。

562ファイルの保守的な候補抽出から90ファイル・95箇所を調べ、100のSource版を照合して静的レビューを受け入れた。設定削除漏れは49ファイル・51箇所、対応済みは36ファイル・38箇所、無関係なliteralは4ファイル・5箇所、所有schema削除による処理は1ファイル・1箇所。動的aliasまで含む全世界の不在証明ではない。

49ファイルは、基礎12、Workflow7、Queue／Conflict14、Product16に分け、重複・脱落がないことを確認した。Workflow7ファイルを修正担当へ割り当て済み。他の42ファイルも契約として登録している。各fixtureのProject／User範囲、transaction、監査済みgraphの保持、undefined ID guard、既存catch、migration検証を維持し、schemaや製品の削除仕様は変更しない。修正後の対象実DB確認はこれから行う。

## 受入と続行

実行前の限定確認手順とHelper更新は[専用記録](../../../2026-10/25/20261025T045000Z-execution-assessment-confirmation.md)の範囲で適用済み。元のJev評価と履歴は保持し、成果物の受入へ流用していない。静的レビューの受入と、実装・機能の受入は区別する。

残るRunner fixture群、Control Planeのconstructor模倣と判断、Protocolの公開互換性、最終Repository検証とCI負荷比較は続行する。Commit、Push、PR、公開、Deployは行っていない。
