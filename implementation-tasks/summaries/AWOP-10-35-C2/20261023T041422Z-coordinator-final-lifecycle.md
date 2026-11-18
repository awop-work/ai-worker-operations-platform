# 契約分割後のProtocol CI lifecycle比較

C4で正式受入した最終Source62入力を使い、CIと同じNode24.22.1／npm11.9.0で同条件のpack比較を行った。Source Hash2767bdcf8d18ba7379a294bedaa134824dee01261346fab95aa569222fb68ab2、生成74ファイルのHash851e5f82b2f9a9752102a31296b2e1aa6a2a91be55d75190697495e426f99f14。入力算法は前の59入力比較と同じで、新owner3ファイルを含む。

| 処理 | 追加Compiler | wall秒 | user秒 | system秒 |
| --- | ---: | ---: | ---: | ---: |
| pack --dry-run、scripts有効 | 1 | 3.38 | 4.31 | 0.41 |
| pack --dry-run --ignore-scripts | 0 | 0.42 | 0.43 | 0.11 |

両方とも成功し、74生成ファイルのbytes、76配布メンバーのpath／size／mode、tarball integrityが一致した。全12公開入口のJSと宣言が含まれる。public prepareはnpm run buildで変わらず、既定のpackで実際にprepare→strict Buildが成功した。最後のCI packにだけflagを付け、公開prepare・npm test・Installの設定へ広げない。

型検査済みTypeScript Toolを使用。所有する使い捨てSource／distコピーと専用npm設定・cacheでoffline実行し、借用node_modulesは読み取りのみ。RepositoryのSource・生成物・設定を変更していない。実行前後の現在Source Hashも一致した。

C4の最終npm testは190/190成功済みであり、この比較で全体Testを繰り返していない。今回の追加Compiler実行は、Sourceが変わった最終候補で、除去する重複仕事と配布物同一性を比較するためのbaseline処理である。

前の59入力・189 Test・70メンバーの計測は旧Snapshotの記録として保持し、新候補の数値へ読み替えない。局所pack比較であり、Hosted全体時間やCPU負荷の改善率、Git Consumerの実再Installは未計測。実際のCI2点編集と独立レビューはこの後に行う。
