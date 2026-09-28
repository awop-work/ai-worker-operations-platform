# AWOP-09-19-C39-D6: Finalizer v2 Commandと結果をControl Planeで接続する

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C39-D4
- 所有Repository：`awop-control-plane`

## 目的

PR URLを必須とするProtocol v2で、Control PlaneがFinalizer Commandを発行し、Runnerの結果を永続化・再送できるようにする。

## Write Scope

- `src/control-server/runner-transport/finalizer-runner-transport.ts`のCommand生成
- `src/control-server/persistence/runner-finalizer-command-queue.ts`の配送・再送境界
- `src/control-server/workflow/finalizer/finalizer-active-execution-read.ts`の保存済みCommand読取境界
- `tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts`のCommand／Result契約Test
- `tests/integration/`のFinalizer配送・再送Test
- `package.json`のProtocol Revision固定
- `package-lock.json`の同Revisionへの更新

## 対象

- [x] 新規Finalizer CommandをProtocol v2で発行する
- [x] URLを含む成功結果を既存の永続キューへそのまま安全に保存・再送する
- [x] 旧v1の保存済みCommand／Resultを勝手にv2成功として扱わず、再送・読取で安全停止する

## 受け入れ条件

- [x] COMMIT→PUSH→DRAFT_PRの新規配送がv2で成立し、実URLを含む結果が永続化される
- [x] 旧形式、URL欠落、番号不一致は安全に拒否され、既存の冪等性・認可・Project境界を保つ
- [x] 対象Test、必要なDB Gate、Typecheck／Lint／Build、`git diff --check`が成功する

## 対象外

- Protocol定義、RunnerのGitHub取得、Task読取投影、Web表示

## 実装メモ

D4でFinalizer Protocol Versionがv2となると、現行`finalizer-runner-transport.ts`の固定`version: 1`では新規Commandを作成できない。D2のTask読取投影とは別に、配送と旧キューの安全境界を確認する。公開RevisionのGitHub取得許可はCoordinatorがCommit確定後に扱う。

## Coordinator Review（attempt-01）

Reportの7 Pathを回収した。Protocol v2のCommand発行、保存済み旧v1の安全拒否、Unit Test、Typecheck、Lint、Build、差分検査は報告上成功。ただし`package.json`とLockfileは許可・指定した公開Commit `292ec01`ではなくローカルRevision `a87c7b9`を指し、`node_modules`の実体も固定Revisionと不一致と報告された。専用`awop_test`はCoordinatorのC33結合確認で利用できたため、指定公開Commitへ依存を固定してClean InstallしたSnapshotでC11の専用DB Gateを実行する。DB Gateと依存整合が未確認のためIN_PROGRESSを維持する。

## Coordinator Review（attempt-02）

Worker Hostが`local-test-db` Environment Profileを安全に取得できず、Codex exec開始前に停止した。実装差分はなく、Ticketの外部前提Blockerではない。Workerは`none` Profileで公開Commit `292ec01`への依存固定と対象検証を進め、専用`awop_test` DB GateはCoordinatorが同じSnapshotで実行する。状態はIN_PROGRESSを維持する。

## Coordinator Review（attempt-03）

Reportの7 Pathと実差分を照合し、Protocol依存が指定済み公開Commit `292ec01`に固定されていることを確認した。Worker環境では外部取得とPrisma生成が失敗したため、Coordinator環境で通常の`npm ci`を行い、Protocolの生成済み契約とPrisma Clientを揃えた。同じSnapshotでControl Plane全体のTypecheck、Repository／Test Build、Lint（既存2 Warning、Errorなし）、対象Unit 24件、`git diff --check`が成功した。`awop_test`の隔離SchemaでC11 Finalizer DB統合Test 3件も成功し、Protocol v2 Command発行、PR URL付きDRAFT_PR結果の永続化と冪等再送、既存のProject認可・WAITING継続を確認した。旧v1、URL欠落、番号不一致は契約Parserと対象Unitの安全停止で確認した。初回の`--ignore-scripts`インストールではProtocolの`dist`が生成されなかったため、通常インストール後の成功結果のみを受入根拠とする。
