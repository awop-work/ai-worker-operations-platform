# AWOP-09-21-C11-D0: Codex CLIとClaude CodeのLocal Adapterを用意する

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/05-local-runner.md`、`requirements/09-interface-and-artifacts.md`
- 対応AC：AWOP-09-21-C11のCLI Adapter境界
- 親：AWOP-09-21-C11
- 依存：AWOP-09-21-C0、AWOP-09-21-C10
- 所有Repository：`awop-runner`

## 目的

Codex CLIとClaude CodeのLocal Runner Adapterを、C3のCommit `064a8d8`にあるConversation Host FactoryとC0契約に接続できる形で実装する。C3のControl Plane往復完成を待たず、CLI固有の起動・入出力と安全な失敗処理を固定する。

## Write Scope

- `src/runtime/cli-adapters/`
- `tests/unit/awop-09-21-c11-d0/`
- `tests/integration/awop-09-21-c11-d0/`

## 対象

- [x] Codex CLIとClaude Codeの選択、ローカル認証状態、起動・停止、入力・結果の変換を共通Portへ実装する
- [x] C0会話契約とC3 Conversation Host Factoryが受け取れる安全な結果形へ変換する
- [x] 未導入・未認証、Secret候補、過剰Context、失敗・再送を安全に扱う

## 対象外

- C3の既定Host配線、Control Planeとの実往復、外部AIサービスへの実データ送信、Project単位Provider許可の復活
- C11親の本番Composition、AWOP-09-21親の実Provider E2EとPR

## 受け入れ条件

- [x] 両CLIのLocal Adapterが同じPortを実装し、同じC0操作をCLI固有の起動・入出力から型付き結果へ変換できる
- [x] Local stub executableを使ったIntegrationで未導入・未認証、Secret候補、Context上限、停止・再送を検証できる
- [x] Providerの認証情報をControl Plane宛て結果へ含めない

## 検証

- [x] 両AdapterのUnitとstub executable Integration、Typecheck、`git diff --check`（RunnerにLint Scriptなし）

## Coordinator Review（readiness）

C0契約とC10のProvider方針は受入済み。C3のConversation Host Factory APIはRunner Group BranchのCommit `064a8d8`で確認でき、C3はControl Plane C14の本番配送待ちで停止中である。C11-D0は新規Adapter DirectoryにScopeを限定し、C3の未コミット`src/execution/`／`src/transport/`差分に触れない。実Providerへの接続・送信は行わず、Local stubで検証する。C3とC14の受入後にC11親で実接続E2Eを行う。

## Coordinator Review（attempt 2）

申告された3 Pathと、attempt 1から継続する計7 Pathの実ファイルを確認した。CodexのJSONLから最後の`agent_message`だけを採り、途中EventをC0結果へ出さない処理と、認証情報を環境へ継承せずHomebrew配置も探索するPATHを確認した。両Adapterの共通Port、C3 Host Factoryとのstub接続、未導入・未認証・Secret候補・Context上限・停止・重複再送の対象Testを確認した。Workerの対象Unit／Integrationは10/10、Typecheck・Test Compile・Build・`git diff --check`は通過。Runnerの`package.json`にLint Scriptは存在しないためLint欄は実行対象なしとして確認した。他Workerの差分を含めず7 PathをGroup BranchのCommit `5b05d3b`へ確定し、`_accept`でDONEとした。実CLIと外部AIサービスの接続は親C11の受入条件に残す。
