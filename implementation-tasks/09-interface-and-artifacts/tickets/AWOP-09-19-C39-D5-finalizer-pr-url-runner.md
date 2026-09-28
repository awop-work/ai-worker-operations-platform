# AWOP-09-19-C39-D5: RunnerのDraft PR結果へ実URLを保存する

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C39-D4
- 所有Repository：`awop-runner`

## 目的

RunnerがGitHubで確認したDraft PRのURLを番号とともに成功結果へ載せ、再送時も同じ結果を保持する。

## Write Scope

- `finalizer/git-finalizer.ts`のPR観測・成功結果
- `finalizer/process-ports.ts`の`gh pr list`読取
- `tests/finalizer/git-finalizer.test.ts`の作成済み・新規・再送Test
- `tests/integration/awop-09-19-c11-finalizer-production-session.test.ts`のResult配送Test
- `tests/unit/awop-09-19-c11-finalizer-production-session.test.ts`の必要な契約Test
- `remote-cancel-http.ts`のFinalizer Claim／DeliveryだけのProtocol Version境界
- `package.json`のProtocol Revision固定
- `package-lock.json`の同Revisionへの更新

## 対象

- [x] `gh pr list`の実URLを読み、PR番号・Branch・Commit・Draft状態の確認結果と結び付ける
- [x] 既存PR、新規作成後の確認、作成応答不明からの照合で同じURLを結果へ含める
- [x] URL欠落・番号不一致・不正URLなら成功結果を配送せず安全停止する

## 受け入れ条件

- [x] 成功したDraft PR結果に実URLと番号が保存・配送され、再送でも同じ値となる
- [x] 実PRが確認できない場合は架空URLを作らない
- [x] 対象Test、Typecheck／Lint／Build、`git diff --check`が成功する

## 対象外

- Protocol定義、Control Plane投影、Web表示、実際のGitHub PR作成

## 実装メモ

D4の公開Revisionを依存へ固定する。GitHubの`gh pr list --json`にURLを加え、取得値をProtocolの検証へ渡す。実GitHubへのPR作成をTestで行わない。外部Protocol取得の許可はCoordinatorが公開Commitを確定した後、対象と範囲を示して扱う。

## Coordinator Review（attempt-01）

Reportの7 Pathを回収した。PR URLの取得・検証・成功結果への保存と対象Test、Typecheck、Build、差分検査は成功。ただしProtocol v2へ依存を上げたことで、同Repositoryの`remote-cancel-http.ts`に残るFinalizer Claim／Deliveryの固定`version: 1`が全体Unit Testを失敗させている。Remote Cancel系の別Protocol Versionは変更せず、この2箇所と既存HTTP Session境界Testを本Ticketの最小Write Scopeへ追加する。部分成果のためIN_PROGRESSを維持し、修正後に全体Testを確認する。

## Coordinator Review（attempt-02）

Reportの8 Pathと実差分を照合した。Protocol依存は許可済み公開Commit `292ec01`に固定し、`gh pr list`の実URLをPR番号・Branch・Commit・Draft状態と照合する。作成済み、新規作成、作成応答不明の再照合、URL欠落・番号不一致の安全停止を対象Testで確認した。Finalizer HTTP Claim／Deliveryはv2で、Remote Cancel v1の箇所は変更されていない。Workerの対象25 Test、Typecheck、Build、差分検査は成功し、Coordinatorも全330件のUnit Testと`git diff --check`を再実行して成功した。RunnerにはLint Scriptがないため実行対象なし。実GitHubへのPR作成は行っていない。
