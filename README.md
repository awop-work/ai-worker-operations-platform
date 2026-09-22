# AI Worker Operations Platform

AWOPのシステム要件、Architecture、ADR、実装計画を管理する仕様Repositoryです。Application Runtime Sourceは責務ごとの独立Repositoryへ分離されています。

## Repository構成

- [`ka-akehi/awop-control-plane`](https://github.com/ka-akehi/awop-control-plane): Control Server、HTTP API、Workflow Controller、Domain、Persistence、Prisma、Server側CI
- [`ka-akehi/awop-web`](https://github.com/ka-akehi/awop-web): Browser UI、Browser API Client、Web固有Build / Test / Release
- [`ka-akehi/awop-runner`](https://github.com/ka-akehi/awop-runner): macOS Local Runner、AI CLI、Git / Worktree、Native Bridge、Packaging、Runner Release
- [`ka-akehi/awop-protocol`](https://github.com/ka-akehi/awop-protocol): `common` / `browser-api` / `runner-api` のVersion付きCross-boundary契約

このRepositoryにはApplication Runtime Source、Prisma、Server / RunnerのBuild成果物やRelease Pipelineを置きません。

## 正本

- システム要件: [`requirements/`](requirements/)
- Architecture: [`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)
- Repository分離ADR: [`docs/adr/0008-decoupled-application-and-repository-boundaries.md`](docs/adr/0008-decoupled-application-and-repository-boundaries.md)
- 実装計画: [`implementation-plan.md`](implementation-plan.md)
- 実装Task: [`implementation-tasks/`](implementation-tasks/)

## Runtime境界

Production公開Originは`https://awop.app`です。BrowserはReverse Proxy経由でWeb / Control Planeへ接続し、Local Runnerへ直接接続しません。Control PlaneとLocal RunnerはVersion付きProtocolを介してHTTPS / WSSで通信します。

Repository分割はRuntime Process分割を強制しません。Runtime責務とSecurity境界は`requirements/`を正本として維持します。

## Development Agent Coordination

仕様・Ticketの司令塔はこのRepositoryに維持し、Application実装だけを所有RepositoryへRouteする4-Agent Coordinationを利用できます。

```sh
npm install
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`awop-control-plane`、`awop-web`、`awop-runner`、`awop-protocol`をこのRepositoryと同じ親Directoryへcloneするのが既定です。別の場所に置く場合は`.agents/coordination/README.md`の環境変数を指定します。Runtime Taskの実装Sourceはこの仕様Repositoryへ戻りません。
