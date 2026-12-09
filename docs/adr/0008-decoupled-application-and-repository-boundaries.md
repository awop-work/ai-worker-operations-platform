# ADR 0008: ApplicationとRepositoryの疎結合境界

- 状態: 採用
- 日付: 2026-09-09
- 実装状況更新: 2026-12-09
- 置換対象: ADR 0001のRepository / Package境界に関する決定

## 背景

初期実装ではWeb、Control Server、Local Runner、共有Codeを単一Repositoryへ配置した。しかしLocal Runner、Control Plane、WebはBuild、Release、Security、障害範囲、更新頻度が異なる。特にRunnerはユーザーPCへ配布され、Serverと同時Deploymentできない。

要件ではControl Serverが中央管理、Local Runnerがローカル実行を担当する独立System Boundaryとして定義されており、Repository / Process構成はその責務とSecurity境界を満たす範囲で設計時に決定できる。

## 決定

アプリケーションと公開通信契約を、次のリポジトリに分ける。

1. `awop-control-plane` がHTTP / WSS API、Workflow Controller、DB接続とSQL Migration、Server CIを持つ。
2. `awop-web` がNext.js Browser UI、Browser API Client、WebのCIとリリースを持つ。
3. `awop-runner` がmacOS Local Runner、Native Bridge、パッケージング、RunnerのCIとリリースを持つ。
4. `awop-protocol` が `common`、`browser-api`、`runner-api` のSchema、Envelope、Errorとバージョン規則を持つ。

`awop-protocol`はRuntime Serviceではない。実際のServer入口はControl Planeが所有するHTTP / WSS endpointである。

Control Planeの業務処理はProject Access、Repository Map、Workflowの独立したRustライブラリに分ける。各ライブラリはソースと単独CIを所有し、本体は固定リビジョンをビルド時に取り込む。永続化の責務や複数領域にまたがるトランザクションの扱いはADR 0009で定める。 [ADR 0009](0009-control-plane-crate-ownership.md)

## 実装状況

2026-09-10時点で物理Repository分離まで実施した。

- Runner Source / Native Bridge / Packaging / Releaseは`ka-akehi/awop-runner`が所有する
- Protocol SourceとCompatibility Versionは`ka-akehi/awop-protocol`が所有する
- Control Plane Runtime Source、Prisma、Server CIは`ka-akehi/awop-control-plane`が所有する
- Browser UI / Browser API Clientは`ka-akehi/awop-web`が所有する
- この仕様RepositoryにはApplication Runtime Sourceを残さない
- Cross-boundary consumerは`@awop/protocol`のimmutable versionへ固定する

2026-12-09に、3つの業務ライブラリを独立リポジトリに移し、固定リビジョンを使う構成を `awop-control-plane` の `develop` に取り込んだ。 [ADR 0009](0009-control-plane-crate-ownership.md)

## Protocol Version境界

BrowserはControl Serverと比較的同時更新しやすい一方、RunnerはユーザーPC上に複数Versionが存在し得る。このためBrowser API Contract VersionとRunner API Contract Versionを独立させる。

```text
@awop/protocol/common
@awop/protocol/browser-api
@awop/protocol/runner-api
```

共通Envelopeを利用しても、Browser APIとRunner APIのcompatibility lifecycleを同一にはしない。

## Runtime上維持する決定

- Control Serverが正式なWorkflow状態を管理する
- Local RunnerはControl Serverの永続状態を直接変更しない
- Browserは内部APIを通じて操作し、Local Runnerへ直接接続しない
- Local RunnerはAI CLI、Git、Worktree、TestをユーザーPC上で実行する
- Production originは`https://awop.app`とし、Reverse Proxyで同一Originへ集約する
- Repository分割はRuntime Process分割やMicroservice化を意味しない

## 理由

### Release lifecycleの分離

Runner、Web、Control Planeを独立Build / Releaseでき、片方の内部Dependency変更が別Componentの更新を暗黙に要求しない。

### Security境界の分離

Runner Credential / Keychain / Repository Path、Control Plane DB / Session / Persistence、Browser runtimeを異なるSource ownershipへ分ける。

### Version付き契約

Web、Control Plane、Runner間で通信に使う型とvalidationは`awop-protocol`の公開契約に集約する。Control Planeの業務ライブラリはRustの公開APIをビルド時の境界とする。

## 結果

- Component固有DependencyとRelease lifecycleを分離できる
- Runnerの複数Version互換性を明示的に扱える
- BrowserからControl Plane Sourceへの再結合を防げる
- Security Reviewと障害範囲をRepository単位で明確化できる
- Cross-repository変更ではProtocol compatibilityと複数PRの調整が必要になる

詳細は`docs/architecture/system-architecture.md`を参照する。
