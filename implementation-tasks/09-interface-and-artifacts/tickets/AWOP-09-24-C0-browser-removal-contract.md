# AWOP-09-24-C0: Project／参加者削除のBrowser契約

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親：AWOP-09-24
- 所有Repository：awop-protocol
- 依存：なし
- 対応要件：requirements/02-project-access.md §4.6

## 目的

Project／参加者削除のServer・Webが同じ型付き契約を扱う。

## Write Scope

- `browser-api/`
- `tests/`（Project／参加者削除契約のTestのみ）

## 受け入れ条件

- [x] 現在のProject名／Versionを削除確認に使える最小契約を定義する
- [x] Project削除と参加者解除の入力・結果・安全な拒否理由を既存Browser契約の形式で定義する
- [x] Client指定Path、外部Git削除、Userアカウント削除を含めない
- [x] 古いVersion・不正入力・越境を各Ownerが検査できる契約にする
- [x] 型検査・契約Test・diff checkで確認する

## 対象外

Server認可・DB／Storage削除、UI、GitHub公開、不要な共通化。

## READYとCoordinator Handoff

### attempt-01 Review

削除入力・結果・境界検査と97件のTest成功を確認済み。現在のProject名／Versionを確認画面へ渡す読取契約が不足している。既存WebのProjectSettingsView.projectにはprojectId／nameだけがあり、Project versionはない。後続Ownerが同じVersionを取得できる最小の確認Snapshot契約と局所Testを追加する。Server／Web実装は変更しない。参加者確認にも既存Membership versionを使い、不要な新しい権限や削除対象を追加しない。Host指定実行先を使い、Coordinatorが専用09-23 Groupへ差分を同期する。C1は既存PortのServer実装を先行中で、確定した契約接続後に受入する。

### attempt-02 Acceptance

4 Pathの実差分・所有Scope・確認Snapshotと入力へのVersion継承・不正入力／越境拒否を確認。型検査、契約Test 99件、pack dry-run、diff check成功を確認して受入。専用GroupのCommitは14ae475。削除ServerとUI接続はC1／C2／C3で確認する。

ローカルConsumer用配布実体は仕様Repositoryの `node_modules/.cache/awop-coordination/AWOP-09-23-C0/awop-protocol-0.1.0.tgz` に保管する。SHA-256は `eaf876c8a6471e5f8019c09b1e73e8bd5e059b2df672e0bf84c7c9d796414c64`。C1／C2／C3の受入完了まで削除せず、Consumer開始時にchecksumと実体を確認する。ローカル検証用に限定し、絶対Path・file依存をCommitしない。GitHub公開・正式依存固定は親の引渡し工程で扱う。

利用者の実削除Policyは確定済み。専用Worktree Coordinator指定のローカル引渡し先、Branch coordination/awop-09-23-project-removal、Base a81e672を使う。通常Groupの09-21／09-22 Sourceは変更しない。Web C3は別RepositoryでUI先行中、ProtocolにActive Workerなし。新しいnpm依存やGitHub公開を行わず既存依存で検証する。サーバー削除実装は後続Ownerへ委ねる。現在のBrowser契約の所有境界と最小のRole認可情報を保ち、未実装の未来用オプションや汎用削除Frameworkを追加しない。成果は型付き入力／読取／結果の局所契約とTestに限定する。

## 改番履歴

利用者指定によりAWOP-09-23からAWOP-09-24へ改番。旧番号のWorker attempt／Report／Summaryは監査記録として保持し、同じ成果を引き継ぐ。既存Group Branch・Test Path・ローカル配布実体の名称は履歴として維持する。
