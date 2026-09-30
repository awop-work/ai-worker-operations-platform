# AWOP-09-21-C11: RunnerでClaude CodeとCodex CLIを実接続する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（先行C11-D0を除く）
- 対応要件：`requirements/05-local-runner.md`（05-local-runner、09-interface-and-artifacts、12-acceptance-scenarios AC-02／AC-27、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C3、AWOP-09-21-C10、AWOP-09-21-C11-D0
- 所有Repository：`awop-runner`

## 目的

RunnerでClaude CodeとCodex CLIを実接続する。

## 先行Ticket

- [C11-D0](./AWOP-09-21-C11-D0-runner-cli-adapters.md)：両CLIのLocal Adapterとstub executable検証

## Write Scope

- `src/runtime/`
- `src/execution/`
- `src/security/`
- `tests/`

## 対象

- [x] Runner Ownerが認証済みCodex CLIまたはClaude Codeを選択し、CLI固有起動・入出力をLocal Runner内のAdapterで扱う
- [x] 両CLIから共通のTask／会話／Execution結果契約へ変換する
- [x] Project単位のProvider／Adapter許可を起動条件から除き、Task権限、Binding、Context／Secret制限を維持する

## 対象外

- 第三のAI CLI、Project単位のProvider許可復活

## 受け入れ条件

- [x] 両CLIのLocal AdapterとRunner本番Compositionを共通契約へ接続し、Requestから検証済み変更までの各境界を合成Fixtureで確認する
- [x] 未設定・未認証CLI、権限外Task、Secret候補、過剰Context送信を拒否する
- [x] Provider Accountの認証情報をControl Planeへ送らない

## 検証

- [x] Codex CLIとClaude CodeのLocal stubによるComposition・境界Test
- [x] 失敗・再送・Context制限の否定系

両CLIを認証済みProviderへ接続する代表E2Eは、利用者指示により子Ticketの局所受入後、親AWOP-09-21の最終統合Gateでまとめて実施する。

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness）

依存C3、C10、C11-D0はDONE。Runner Group Branch `coordination/awop-09-21-implementation`にC3の認証付き会話Transport Commit `93dde9f`とC11-D0の両Local Adapter Commit `5b05d3b`がある。C8-D1由来の未Commit差分9 Pathは保持されており、Workerはそれらを上書き・混入せずC11差分を分離する。実Codex／Claude Codeとの外部接続、認証情報の利用・送信、およびGitHub操作は別途許可範囲を確認する。先行できる本番CompositionとLocal stubによる契約・安全境界の作業を開始する。

## Coordinator Review（attempt-02）

Worker Reportは`partial`。Runner Ownerによる両CLI選択とInstalled Task Hostへの接続を5 Pathで実装し、C8-D1の差分は保持されている。Typecheck、Build、対象14 Testは成功した。実認証済みCLIでのE2Eは未実施のため、対象・検証・否定系のEvidenceを一括整理して同じTicketを継続する。実Provider接続は許可範囲を確認するまで実行しない。

## Coordinator Review（attempt-03）

Worker Reportは`partial`。両CLIの選択・認可境界・Secret／Context制限・再送・Credential隔離の局所実装とTestを追加した。Typecheck、Build、Unit 419件、対象46件が成功した。全IntegrationにはC11以外のmacOS境界で2件失敗がある。実認証済みCodex CLI／Claude CodeのE2EがTicketの受入条件として残るためIN_PROGRESSを維持し、外部接続の許可範囲を確認する。

## Coordinator Review（検証順序の変更）

利用者の指示に従い、実認証済み両CLIを含むE2Eを親AWOP-09-21の最終統合Gateへ移した。C11では本番CompositionとLocal stubによる契約・安全境界を受け入れる。外部Provider接続の許可確認は最終Gateまで保留し、許可済みとみなさない。

## Coordinator Review（attempt-04）

Runner Owner選択の内部Composition、Codex／Claude Local stub、絶対Path拒否、権限・Secret・Contextの否定系を確認した。Typecheck、Build、Unit 429件成功・2件skip、対象Integration 6件成功。ただし通常の`main.ts`起動は`runRunnerInstalledService({})`で、選択値はTestが`createInstalledDefaultTaskServiceOptions`へ直接注入している。Runner Ownerが実際の起動時に選択し、その値が本番Compositionへ届く経路を確認できないためIN_PROGRESSを維持する。実Provider E2Eは親の最終Gateでよい。

## Coordinator Review（attempt-05）

通常のinstalled service起動がローカル`RUNNER_CLI_PROVIDER`を読み、`CODEX`／`CLAUDE_CODE`だけを本番Compositionへ渡す差分を確認した。未設定は会話Hostを無効、未知値は値を露出せず安全停止する。両CLIの起動経路からの合成Test、既存C11境界Test、Unit 431件成功・2件skip、Typecheck・Build・差分Checkを確認した。実認証済み両CLIの代表E2Eは親AWOP-09-21の最終Gateに残す。
