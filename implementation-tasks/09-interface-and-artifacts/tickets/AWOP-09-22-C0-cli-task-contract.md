# AWOP-09-22-C0: CLI受領・結果通知の共通契約

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/06-task-assignment.md`、`09-interface-and-artifacts.md`
- 対応AC：AWOP-09-22の該当受け入れ条件
- 親：AWOP-09-22
- 依存：AWOP-09-21-C0
- 所有Repository：`awop-protocol`

## 目的

AI CLIからのTask受領と、実行中にRunnerから返すWorker結果・追加判断要求を、Webと共通の識別子で安全に配送できる契約にする。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] CLI利用者、Project、Task、Runner Binding、明示操作IDを識別する受領・再開Requestと結果を表す
- [x] Worker結果と追加判断要求をTask／Execution／Sessionへ紐付け、Webへ公開する状態とCLIだけの内容を区別する

## 対象外

- 認可判定、CLI固有の画面、未加工Session出力の転送

## 受け入れ条件

- [x] 必須識別子の欠落、古いVersion、異なる操作内容でのID再利用を拒否できる
- [x] Codex CLIとClaude Codeが共通契約で受領結果とWorker通知を扱える

## 検証

- [x] Parserの正常・欠落・重複・Version不一致Test
- [x] TypecheckとBuild
