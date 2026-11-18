# AWOP-10-35-C0 Node.js更新後の検証

基点93ca4c41936eb79ef1723899aabe3c2238b3f7deと、利用者によるNode.js24.22.1更新を含むSnapshotで確認した。今回の修正はCIのCritical DB準備でmaintenance Buildの直後に既存remaining:compiledを追加するもの。19 Testの一覧、通常check、Job名、trigger、DB reset／隔離・Jiti・TAP無skip guardは維持した。

- `npm run check`: Node24.22.1で成功。2185件中1935 pass、250件は通常CIで実DB無効による既存skip、失敗・cancel・todoなし。型検査、Lint、Buildも終了0。777.323秒。
- 必須Critical DB: 新規のloopback専用PostgreSQL16 containerとawop_testを作成し、既存Actionの検証・migration・schema所有権・reset／TAP guardを実行。19ファイル、89 Testすべてpass。失敗・skip・cancel・todoなし。469.261秒。使い捨てcontainerを削除し、既存開発DBを操作していない。
- Cleanな出力へ既存alias／maintenance／remainingをcompileし、resetとDemo CLIを生成した。初回は検証用PATHにDockerがなくDB起動前に停止したため、検索先を修正し、成功済みBuildを再利用してDB検証だけ再開した。
- `git diff --check`成功。Node更新の既存差分を保持。インストール、GitHub変更操作、Commit、Pushなし。

Source Snapshot SHA-256: 7dafa0fcb3d6516c39bcb1225bac13d9ce7acec0ef5b39c40ea075c2c19e8b23。

時刻はローカル同時検証時の値であり、旧SnapshotやHosted CIと同条件の改善率ではない。通常checkの250 skipを必須実DB検証の成功には算入していない。正式Hosted CIとHuman Gate専用Job全体は未実行。旧Node24.14の成功は別記録として保持した。
