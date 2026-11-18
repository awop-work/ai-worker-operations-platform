# Runner 境界の判定整理

Runner の実行結果、初期解析、Session、認証情報、VM Host の入力について、長い条件式を各項目の検査に整理した。VM の識別情報と authenticated result channel、Session と Restore Generation、解析対象の Project・Repository・Commit・Map の照合を維持した。

- Runner の製品用・テスト用 TypeScript 型検査、および対象の実行・VM・通信・認証・解析・再送テストが成功した。実 Git を使う 1 件は最後の検証に回すため対象から外した。
- Session ID の文字判定は、全 Unicode コードポイントで変更前後の一致を確認した。
- 検証した 7 ファイルが反映後の内容と一致し、差分の空白検査が成功した。
