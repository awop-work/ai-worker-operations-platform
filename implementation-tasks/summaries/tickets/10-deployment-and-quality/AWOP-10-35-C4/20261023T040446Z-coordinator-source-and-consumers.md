# Protocol責務分離のSourceとConsumer確認

Coordinatorが、変更前の検証用コピーと現在Sourceを型検査済みTypeScript Toolで比較した。初期解析37・会話114・CLI Task127、計278のtop-level宣言／本体が一字違わず移動し、旧集約に残る定義はAvailabilityの1件だけだった。import／互換reexportはこの本体比較と分け、独立レビューで依存方向を確認する。

変更前59入力のHashは0eedfd0260f5eb2fddcc0e975c52447a2ffc9064cac0de17d9ba5796a3bf274e。新owner3ファイルを含む現在62入力は2767bdcf8d18ba7379a294bedaa134824dee01261346fab95aa569222fb68ab2。算法は.nvmrc／package.json／tsconfig.json／index.tsと4ディレクトリ内の全.tsを相対path順に並べ、path＋NUL＋bytes＋NULをSHA-256へ渡す。既存59入力のうち、旧集約・2内部importer・境界Testを除く55ファイルはbyte一致。登録／Finalizerの受入済みowner、Node更新、CIとREADMEも保持された。

生成物74ファイルの相対path順Hashは851e5f82b2f9a9752102a31296b2e1aa6a2a91be55d75190697495e426f99f14。Workerはこの最終候補でstrict Buildと190/190 Test（0fail／skip）、76配布ファイル、106の前後比較、型／brandとfresh importを確認した。Coordinatorはその完了報告だけで受入せず、Source比較と以下のConsumer確認を追加した。

| Consumer | 現Sourceの型検査対象 | 候補Protocolへのimport数 | 診断 | fresh公開入口 |
| --- | ---: | ---: | ---: | ---: |
| Control Plane | 655ファイル | 400 | 0 | 12成功 |
| Runner | 160ファイル | 152 | 0 | 12成功 |
| Web | 91ファイル | 5 | 0 | 12成功 |

3 Consumerをそれぞれ使い捨てSourceコピーへ移し、候補Packageをコピーした専用node_modulesへ解決した。全Protocol importがこの候補Packageへ解決することを確認し、既存の固定Packageへの誤解決を防いだ。元のSource・pin・node_modulesは変更していない。Node24.22.1で、全12公開入口を各Consumerからfresh processでimportした。

Consumer runtime全体、Next生成route型／framework build、DB、Hosted CIを実行した証拠ではない。これらは親の最終横断確認に残る。独立レビューは進行中で、正式受入はまだ行っていない。

## 実行記録の直接確認

Coordinatorが内部の実行記録と一時検証Toolを読み、最終npm testの実出力が190pass・0fail／skip／cancel／todoであること、全106の前後比較が一致して記録されたことを確認した。比較は正常43・拒否63で、値・直列化順・深いfreeze・共有参照・error属性／prototype・getter／proxyの観測順を比較し、不一致なら停止する実装だった。

baseline／candidateの型Fixtureはそれぞれ18件、計36件の負のbrand検査を含み、strict・skipLibCheck=falseで確認されている。Packageからの型解決Fixtureも成功。全12公開入口と2内部importer・3新ownerの計17種類を最初に読むfresh processがすべて成功し、名前集合・公開参照同一性・alias群・値の形状を確認した実出力も存在する。生成されたJSはTypeScriptからの出力で、手書きJSの追加ではない。

[独立レビュー](../../../2026-10/23/20261023T040346Z-protocol-c4-final-review-20261023-slot-1-attempt-01.md)も完了し、全変更SourceとTestを読了、導入されたactionableな指摘なし。210公開名と215宣言kind／nameの組が保持され、37実行moduleの依存は循環なし。レビュー報告を受入済みだが、対象C4の4条件は別途評価してから受入する。
