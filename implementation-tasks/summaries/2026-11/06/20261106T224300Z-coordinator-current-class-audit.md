# 現行製品コードのクラス確認

- Worker: Coordinator
- Outcome: completed（指定範囲の静的確認）
- Execution Repository: control-plane / protocol / runner / web
- Updated At: 2026-11-06T22:43:00Z

現行TypeScriptの構文木を確認し、Control Planeの`src` 620ファイル、Runnerの`src` 153ファイル、Webの`src` 88ファイル、Protocolの製品ソース35ファイルで、クラス宣言とクラス式は見つからなかった。組み込みクラスの利用は対象外。

確認は非ignoredの`.ts`／`.tsx`製品ソースに限り、型宣言ファイル、テスト、スクリプト、依存物と生成物は含まない。この確認だけで、不要なError factoryや複雑な条件分岐がすべて整理されたとは判断しない。製品コードの変更は行っていない。

Control Planeの`defineErrorFamily`のうち、型引数で引数なしと明示されたものは4系統だった。復旧世代のadvance専用系統は定義モジュール内だけで判定し、別の3系統は判定関数を他の製品ソースから参照している。後者は単純削除で既存の失敗分類を変える可能性があるため、呼出先の確認なしに変更していない。この集計は明示的な空tuple型を持つ定義に限る。

復旧世代のadvance専用系統の反映後、同じ4 Repositoryの製品ソースを構文木で再確認した。名前にErrorを含む引数なしの関数・変数関数で、直接`new Error`を生成するものは見つからなかった。`defineErrorFamily`へ渡すcallbackや、引数を受け取る生成関数はこの確認に含めない。
