# ADR 0001: RepositoryとProcessの初期境界

- 状態: ADR 0008によりRepository / Package境界の決定を置換。Runtime責務境界は継続
- 日付: 2026-08-20
- 後続決定: [ADR 0008: ApplicationとRepositoryの疎結合境界](0008-decoupled-application-and-repository-boundaries.md)

## 背景

要件17.2ではTypeScript、Next.js、macOS Local Runnerを使う一方、Repository構成とProcess分割は設計時に決めるとしている。開発基盤は後続チケットが同じBuild、Lint、型検査、Unit Testを使える必要がある。

## 決定

初期実装は単一のnpm Packageとし、`src`内をWeb、Control Server、Local Runner、共有Codeに分ける。Next.jsのServer processがWeb APIとWorkflow Controllerを担い、Local Runnerだけを別Build、別Processにする。Test Fixtureは`tests/fixtures`へ置く。

初期リリースではNext.jsとWorkflow Controllerを一つのControl Server process、かつ一つのActive instanceとして動かす。Browserは内部APIを通じて操作し、Workflowの正式な状態変更はこのActive instanceだけが行う。Local RunnerはSupervisor、AI CLI、Git、Worktree、Test Commandを実行して結果を報告するが、Control Serverの永続状態を直接変更しない。

この同居構成ではControl Server processの停止によりWeb APIと新しいWorkflow状態遷移が同時に停止する。一方、Local Runner processの停止はControl Server processを停止させない。実行中処理のLease、再送、再接続、状態照合は後続チケットで定義し、この基盤では動作を先取りしない。

共有CodeはBrowser固有API、Keychain、File System、子Processに依存させない。Local Runnerから参照する共有Codeでは実行時に解決できないPath Aliasを使わない。

WebとLocal Runnerの環境設定ファイルを分ける。Control Server用Secretが後から増えても、Local Runnerへ暗黙に渡さない。

AWOP-01-01ではDocker Composeを使わない。PostgreSQLを導入するAWOP-01-03でローカルDBの起動範囲を決め、公開環境のCaddy、PostgreSQL、Artifact Volumeは領域10のDeploy設計で決める。

## 理由

管理を担うControl Serverと、開発端末でCodeを実行するLocal Runnerの信頼境界をProcessで分離できる。状態変更主体と障害範囲も明確になる。現段階でnpm workspace、Monorepo用Build Tool、Control Server内の追加Processを導入しても受け入れ条件は増えないため、単一Packageを選ぶ。

## 見直し条件

Workflow Controllerを独立してScaleまたは再起動する必要が確認された場合、もしくはWebとRunnerで依存関係の競合が発生した場合にProcessまたはPackage境界を見直す。共有契約のImport先を固定しているため、業務Codeを変更せずに分離できる構成を保つ。

この見直し条件に基づくRepository / Package境界の後続決定はADR 0008で行う。Control ServerとLocal RunnerのRuntime責務分離は引き続き本ADRの決定を維持する。
