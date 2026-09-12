# Agent Runtimeの隔離

CoordinatorとWorker Hostは、既定で仕様Repositoryの `implementation-tasks/runtime/` を共有する。Runtimeは割当・attemptとSessionの一時情報であり、正式Ticket・要件・永続Summaryを置き換えない。

## Test用Runtime

使い捨ての検証では `AWOP_RUNTIME_ROOT` を専用Directoryに設定する。未設定・空文字なら既定値、相対Pathなら仕様Repository基準、絶対Pathなら指定先を使う。

```sh
AWOP_RUNTIME_ROOT=/tmp/awop-agent-runtime-test npm run agents -- status
```

Launcherが同じ値を各paneへ渡す。Test用Rootと実稼働Rootを分け、Test cleanupで削除するのはTest自身が作成したDirectoryだけにする。稼働中Sessionのstate・Report・Worktreeを削除して検証環境を作らない。

Runtimeには `state.json`、`session.json`、回収前の `worker-host/`、回収済みの `reports/` があり、Runtime Repository用のSession Worktreeは `repositories/<key>` に置かれる。WorkerのCWDと仕様Repositoryの判断根拠を分ける。

## 自動検証

```sh
npm run check:agents
npm run agents -- --help
```

`tests/agents/` のTestは、Transport状態とtimeout、Report handoff、Repository routing、使い捨てGit Worktree等を確認する。必要な対象だけ実行する場合は先に `npm run agents:build` を使い、生成された `dist/repository-agents/tests/agents/*.test.js` を指定する。

これらの成功は実機WezTerm上のSession起動・対話全体の検証とは区別する。Liveのstart／stop確認が必要なら利用者が管理するSessionと明確に分ける。Coordinator自身からSessionを停止しない。

## 復旧判断

TransportのUNAVAILABLEをSTOPPEDとみなしてRuntimeを初期化しない。接続・権限・timeoutと実paneを確認し、状態を保持する。Runtime schema移行は停止後に実施し、正式TicketとEvidenceから復旧する。
