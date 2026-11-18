# Control Plane CI準備コマンドの実行確認

C0の現在ソース1376ファイル（SHA-256 `7dafa0fcb3d6516c39bcb1225bac13d9ce7acec0ef5b39c40ea075c2c19e8b23`）を使い、生成物とPrisma Clientがない使い捨て環境でCIの2コマンドを実行した。

- Node.js 24.22.1 / npm 11.19.1。`npm run build:repository-maintenance` はPrisma生成、alias tool、maintenanceコンパイルを含み成功（8.110秒）。続く `npm run build:repository-remaining:compiled` も成功（19.674秒）。
- Prisma本体・関連パッケージ・生成先は使い捨て領域にコピーし、ほかの既存依存は読み取り利用した。インストール、外部接続、DB接続・リセットは実行していない。
- reset CLIのSHA-256は `d5ba3ee9f8960f9b6d6303ceb825d7b6d0d8e3741f7e7d27533cd3905ed6c4c5`、Demo CLIは `a43e2451ef3dcd4ee2fda4733f4d49b084c1f38d8709d97fa58d3bb06ded25ff`。先の実DB89件検証で使用した生成物と一致した。両CLIをNodeで起動し、import解決後に想定どおり必須DB URL不足で停止することを確認した。

先のfresh-copy検証は生成済みPrisma Clientを使用し、コンパイル部分を分けて実行していた。これをCIのmaintenance wrapper全体と同一の実行として説明した記述を訂正する。今回の実行で、Prisma生成を含む2コマンド自体の成功を補った。通常checkと実DB89件の成功結果はソースと生成物の一致に基づき再利用し、繰り返していない。Hosted CI、全Human Gate job、同一依存・環境だったことの遡及的な保証は含まない。
