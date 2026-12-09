# AWOP-09-21-C2 実行Summary

- Task: AWOP-09-21-C2
- Worker: coordinator
- Attempt: Rustの初期Plan結果の競合検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:08:49Z

## 実行結果

Control Plane `38a5020` の既存の初期計画Fixtureを使い、同じProject・同じ冪等キーに送った3件の結果を、別トランザクションで競合させた。先行結果のProjectロックで後続2件が実際に待機したことをPostgreSQLで確認した。先行の結果が受理され、同じ結果は `DUPLICATE`、提案したTaskのGoalが異なる結果は競合として拒否された。Plan、Group、Task、Queue、競合判定、適用済み結果は各1件だった。

## 変更Path

- 製品コードの変更なし。競合の検証コードは共通開発基盤に保存し、試験用の一時差分を作業コピーから取り除いた。

## 検証

- 81件のMigrationを適用したローカル専用PostgreSQLをC16と共用した。初期Planの競合試験は1件成功、失敗・skipなし。
- 既存Rust単体試験2件は、ID省略時の既存形式での生成、重複IDの拒否、依存先と循環の拒否、承認範囲の継承を確認した。
- 登録作業ツリーと同じRustソース・fixtureの隔離コピーでも、Protocol `c0fc610` と80件のMigrationを適用した専用DBを使い、初期Planの既存試験1件が成功した。
- 旧TypeScriptの直接呼出し試験では、保存済みの複数Taskに対して一部IDを省略し、順番を変えた提案を照合している。旧製品の受信処理は、受領した結果をトランザクションと `workflowSource` に結び付ける。既存Planの再利用時にIDを解決できない場合は、製品の受付処理が競合で止める。直接呼出し試験での再利用だけを根拠とした修正は行わず、旧データの引継ぎ条件を照合する。

## Follow-up

- 複数のTaskを持つ旧Planの依存グラフを、旧版から引き継いだ保存状態とRustの通常結果受信の組み合わせで照合する確認が残る。
