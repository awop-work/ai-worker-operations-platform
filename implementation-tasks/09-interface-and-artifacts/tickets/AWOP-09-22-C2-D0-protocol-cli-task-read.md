# AWOP-09-22-C2-D0: CLIの割当Task確認契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/06-task-assignment.md`、`requirements/09-interface-and-artifacts.md`
- 対応AC：AWOP-09-22-C2のTask確認と安全な表示
- 親：AWOP-09-22-C2
- 依存：AWOP-09-22-C0
- 所有Repository：`awop-protocol`

## 目的

認証済みCLIから本人の割当Task、着手可否、解除条件を問い合わせて表示するためのRunner／Control Plane共通契約を定義する。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] 問合せ対象の本人・Runner Session・CLI種別と、本人に割り当てられたTaskの識別子・表示名・着手可否・解除条件を型付きで表す
- [x] 受領可能と受領不可を区別し、受領不可の理由を安全な公開値に限る
- [x] 不正な識別子、未知の状態、余剰Field、他の会話／Task結果との取り違えをParserで拒否する

## 対象外

- DB読取・認可、CLI表示、Taskの受領Mutation、未加工CLI Session出力

## 受け入れ条件

- [x] Codex CLIとClaude Codeが同一契約で本人の割当Taskと着手条件を扱える
- [x] Task一覧の通知や取得だけでは受領操作が発生しない

## 検証

- [x] 正常系・拒否系のParser Test、Typecheck、Build、`git diff --check`

## Coordinator Review（readiness）

C0はDONEで、Protocol Repositoryに同一Write ScopeのActive Workerはいない。C2 attempt 1の受領・再開実装にはTask確認契約がなく、Control PlaneのRunner向け読取APIもないため、既存要件を実装可能な責務に分けた。子Ticketではローカル契約を作成し、GitHub公開と依存Revision固定は利用者指示どおり親AWOP-09-22の引渡し時に扱う。

## Coordinator Review（dispatch）

worker-2へ`none` Profile、Protocol Repositoryでattempt 1を割り当てた。Protocolの既存C0受領契約と重複させず、読取だけでTask状態が変わらない契約を作る。

## Coordinator Review（attempt 1／受入）

completed Reportを回収した。読取専用Request／Result、本人・Project・Runner Binding・Session／Generation・CLI種別の照合、Task状態・受領可否・解除条件・安全な拒否Codeの厳格なParserとSerializerを確認した。通知・取得の契約に受領Mutationはない。Codex／Claude Code、空の割当、未知状態、余剰Field、不正表示、越境・古いResult、拒否にTask payloadを含めない否定系Testがある。Worker報告ではProtocol Test 88件、Typecheck、配布Dry Run、差分Checkが通過した。

同じ2ファイルの既存AWOP-09-21-C13-D0未Commit差分を保持したまま、D0のHunkだけを選択してCommit `d53bea7`（2ファイル、756行追加）に確定し、Staged差分Checkを確認した。GitHub公開・依存Revision固定は親AWOP-09-22の引渡し時に扱う。
