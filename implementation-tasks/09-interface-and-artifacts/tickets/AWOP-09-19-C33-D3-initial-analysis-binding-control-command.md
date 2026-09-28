# AWOP-09-19-C33-D3: 初期解析Commandへ認可済みRepository Bindingを渡す

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8
- 親：AWOP-09-19-C33
- 依存：AWOP-09-19-C33-D0、AWOP-09-19-C33-D2
- 所有Repository：`awop-control-plane`

## 目的

初期解析開始時に確認したRepository Runner Binding IDを、解析の再送・配送を通して同じ値として維持し、Runnerへ届ける。

## Write Scope

- `src/control-server/analysis/`の初期解析認可・発行
- `src/control-server/persistence/`の解析Binding保存・再送に必要な範囲
- `src/control-server/runner/initial-analysis-runner-transport.ts`のCommand生成
- `prisma/`の永続契約・Migration（必要な場合に限る）
- `tests/unit/`の初期解析Command Test
- `tests/baseline-analysis-api/`の初期解析Command・Taskless相関Test
- `tests/integration/`の初期解析DB・再送・認可Test
- `package.json`のProtocol Revision更新
- `package-lock.json`のProtocol Revision更新

## 対象

- [x] D0で認可したRepository Runner Binding IDを解析BindingとCommandへ結び付ける
- [x] 再送でも同じIDを届け、Binding差替え後の新規解析は新しいIDを届ける
- [x] 別Project／Repository／Runner、失効・差替え済みBindingを新規Commandに使わない

## 受け入れ条件

- [x] DBを使う新規開始・再送・差替えのTestでID対応と拒否を確認する
- [x] Commandの既存の冪等性と認可・Project境界を保つ
- [x] Typecheck／Lint／Build、対象Test、専用`awop_test` DB Gate、`git diff --check`が成功する

## 対象外

- RunnerのLocal Git Root、Protocol定義の変更、Web画面

## 実装メモ

D2の確定Protocol契約を用いる。旧Commandの安全な扱いをRunner側D1と一致させる。外部GitHub取得が必要な場合は、Coordinatorが対象Commitと差分を確認して接続許可を扱う。

Protocol v2の公開Revisionは`65cda4d9848407ef66428fa0e1bc2a5818653cd7`（Protocol PR #9）。Coordinatorは利用者から、Control Plane Workerがこの公開Commitをnpm依存として読み取り、`package.json`と`package-lock.json`へ固定する許可を取得済み。GitHubへの取得要求に限り、AWOPファイルや秘密情報を送信しない。

## Coordinator Review（attempt-01）

提出差分のBinding ID保存・再送・Command配送と対象Testを確認した。Coordinatorが専用`awop_test`で`awop-09-19-c33-d0-repository-runner-binding`のDB Gateを実行し、3件成功した。Protocol v2のRevisionは依存ファイルへ固定され、ローカル導入済み契約のVersion 2で対象Buildが通る。一方、Migration 53は既存`analysis_bindings`に対応する`repository_runner_bindings`がないと例外で全体を中断する。旧Migrationはその対応を必須にしておらず、以前からある解析行を持つDBの更新ができない。旧行を推測で別Bindingへ結び付けず、安全停止できる移行形に修正し、旧行ありのMigration Testを加える。Worker環境ではGitHub依存の再取得がDNS制約で未確認だったことも記録する。TicketはIN_PROGRESSのままとする。

## Coordinator Acceptance（attempt-02）

Migration 53は旧`analysis_bindings`のBinding IDをNULLのまま保持し、非NULL値にProject境界のFKを適用する。旧行を推測補完せず、読取側はID不明の旧行を安全に拒否する。Coordinatorが専用`awop_test`の隔離Schemaで旧行ありMigration Test 1件、新規開始・再送・Binding差替えDB Test 3件を実行し、全件成功した。Workerの対象Test 18件、Typecheck、Build、Lint、Architecture、差分検査も成功。Protocol v2公開Commit `65cda4d`を依存へ固定済み。Finalizer v2の後続更新はC39-D6に分け、初期解析Binding ID配送の受入条件には含めない。
