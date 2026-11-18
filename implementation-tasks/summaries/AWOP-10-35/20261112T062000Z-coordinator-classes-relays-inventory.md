# Classと再exportの現状確認

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 調査済み
- Execution Repository: control-plane、protocol、runner、web

## 確認結果

4 RepositoryのTypeScript／TSX製品ソースを構文解析し、独自のclass宣言・class式は見つからなかった。テスト、スクリプト、宣言ファイルとTypeScript以外はこの確認の対象外。

再exportだけの製品ファイルは3件だった。Protocolの `index.ts` と `common/index.ts` は `package.json` で指定された公開入口。Control Planeの `src/app/api/runner/v1/conversation/results/route.ts` は独立したHTTP Routeで、Runnerの統合テストがそのURLを参照しているため、分割時に作られた内部中継とは区別した。いずれも削除していない。

Control Planeには、独自エラー生成・識別処理が残っている。たとえば `src/shared/error-family.ts` と、認可・Queue・永続化・Workflowの利用箇所が該当する。エラーの分類やtransaction rollbackに使われている箇所は、呼び出し側を含めて整理する必要がある。

## 検証

構文解析と公開入口・Route参照の読み取りを実施。テスト、DB、ブラウザー、外部サービスは使用していない。
