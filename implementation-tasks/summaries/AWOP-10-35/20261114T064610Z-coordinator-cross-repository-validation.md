# 横断検証

- 現在の Protocol を一時的に参照する隔離コピーで、Control Plane、Runner、Web の型検査を実施した。Control Plane のユニットテスト 2,350 件は全件成功した。
- Control Plane の CI が登録する重要 DB テスト 22 ファイルを、一時スキーマまたは使い捨て PostgreSQL で実施した。準備不足による失敗を準備後に再実行し、必要なケースは成功、skip はなかった。共有 DB のリセットは行っていない。
- Runner はユニットと統合テストを現在の Protocol で実行した。旧エラー契約を期待していた統合テスト 2 件を修正し、Git、ローカルソケット、未署名 DMG、AppKit の環境依存失敗も対象だけ再実行して成功した。実 Guest・署名済み配布の検証は含まない。
- Web の API・表示テストを実行した。レンダリング用 loader の不足で失敗した 2 ファイルは、CI と同じ loader で再実行して成功した。
- 4 Repository の TypeScript 1,808 ファイルを調べ、独自クラス宣言・式は 0 件。再 export のみの 3 ファイルは、公開 Package の入口と Framework の Route 入口だった。
