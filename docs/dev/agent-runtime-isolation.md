# Agent Runtimeの隔離

AgentのCoordination状態とLauncherのSession metadataは、既定ではRepository相対の`implementation-tasks/runtime`へ保存する。通常のCoordinator・Worker運用では、この既定値を変更しない。

## Runtime Rootの差し替え

Testや使い捨ての検証では`AWOP_RUNTIME_ROOT`でRuntime Rootを差し替えられる。

```sh
AWOP_RUNTIME_ROOT=/tmp/awop-agent-runtime npm run agents -- status
```

LauncherとCoordinatorは同じ環境変数を読み、絶対Pathは指定どおり、相対PathはRepository Root基準で解決する。未設定または空文字の場合は、従来どおり`implementation-tasks/runtime`を使う。

Runtime RootにはCoordinatorの`state.json`、Task・Report・Archive・Inboxと、Launcherの`session.json`が含まれる。Testで使うRootは実稼働Rootと異なる一時Directoryにし、既存のTask、Report、Lock、Worker状態を停止・削除・初期化しない。

## 起動paneへの伝播

LauncherはRuntime Rootを一度だけ解決し、Coordinatorと3つのWorkerを起動する各Shell commandへ同じ値を安全にquoteして`AWOP_RUNTIME_ROOT`としてexportする。各paneへ送るRole PromptとCoordinatorのdispatch通知も、固定の`implementation-tasks/runtime`ではなく同じRuntime Root配下のTask・Inbox Pathを案内する。

Repository外のabsolute Runtimeを使う場合も、paneの環境変数、Prompt、dispatch通知、CoordinatorのState保存先が同一Rootを指す。Testではfake WezTermの起動commandと送信Messageを確認し、Test専用の一時Rootだけを削除する。

## Lifecycle Test

`tests/unit/agent-terminal-launcher.test.ts`は`mkdtemp`でTest専用Runtimeを作り、fake WezTermを使った`start`、`status`、`stop`の各子プロセスへ`AWOP_RUNTIME_ROOT`を渡す。LauncherからCoordinatorを起動するときも同じ環境が継承されるため、両方が同じTest Rootを参照する。Test終了時に削除するのはTest用一時Directoryだけである。

単独で確認する場合は次を実行する。

```sh
npm run build:repository-agents
node --test dist/repository-agents/tests/unit/agent-terminal-launcher.test.js
```

通常の検証は`npm run check`で行う。実稼働Coordinatorが起動中でも、Lifecycle Testは実稼働`implementation-tasks/runtime`へ触れないため、協調状態を保持したまま検証できる。
