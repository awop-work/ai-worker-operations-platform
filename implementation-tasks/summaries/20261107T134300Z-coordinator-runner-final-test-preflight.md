# Runner最終検証の準備

Runnerの変更案を入れた隔離コピーで、最終検証に使う既存のIntegrationテスト4ファイルと依存するTypeScriptをコンパイルできた。テスト自体は実行していない。

- `awop-05-11-c2-task-transport` はHTTPSのRequest処理をプロセス内で呼ぶ。実際のTCP接続ではない。
- `awop-12-05-runner-faults` の対象ケースは、一時的なローカルTCP/TLS接続でSessionの再試行を確認する。外部サービスへは接続しない。
- `awop-04-13-host-checkpoint` は一時RepositoryのGit、Worktree、Journal、Checkpointを使う。
- `awop-05-10-c1-macos-installation` はテスト用のインストールFixtureを使い、実OS・署名・公証・配布の確認とは区別する。

変更案を実ソースに反映した後、同一Snapshotを確認しながら実行する手順を準備した。最終実行が失敗、skip、環境制約となった場合は成功と扱わない。
