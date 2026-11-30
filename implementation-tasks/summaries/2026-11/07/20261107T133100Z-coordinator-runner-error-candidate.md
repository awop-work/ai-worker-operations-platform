# Runner Error・入力判定の変更案

- 対象: Initial Analysis、Task受信、Checkpoint、LaunchAgent、Transport認可の6ファイル。現在の未コミット変更を基準に、例外を投げるだけの中継を取り除き、既存の安全なメッセージで組み込みErrorを直接送出する案を作成した。入力境界の長い条件は、判定順を保った個別の検査に整理した。
- 変更案のSHA-256: `1da52223e2f14877413cbdc27ad2a32be6eda46e375d84866fe308f2e91fa8ed`。実際のRunnerソースへの反映はまだ行っていない。
- 隔離環境で変更前後をそれぞれ型検査し、関連テスト170件を実行した。いずれも失敗・skipなし。Initial Analysisは実Gitを使わない10件に限定した。
- 別の47ケースでは、Repository ID、引数、手動統合確認、受信メッセージについて結果・安全なエラーメッセージ・Proxy経由の読み取り順を変更前後で比較し、一致した。Workflowの各識別子不一致も既存テストで確認した。
- 最終検証用に、実Git・Journal、実際のローカルTCP/TLS、インストール用の模擬Fixtureを確認する手順を用意した。既存のTask transportテストはHTTPSの受信処理をプロセス内で呼ぶため、ソケット通信とは区別する。実OS境界と配布物は模擬Fixtureでは確認できない。いずれも変更案に対しては未実施。
