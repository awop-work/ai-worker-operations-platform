# AWOP-02-06-R1: Confirmation Code設計Gateレビュー

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（レビュー）
- 種別：Security設計Gateレビュー
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/13-decisions.md` A-21
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-06
- 依存：AWOP-02-05-D0、AWOP-02-01、AWOP-05-02

## 目的

AWOP-02-06-D0の開始を止めているConfirmation Code生成方式、Digest Purpose／Version、鍵境界、Email／Identity結合を、既存の要件・ADR・実装境界から確定可能な最小契約として整理する。

## Write Scope

- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-06-R1/`

新規Summaryを一つだけ作成する。Product Source、Test、Schema、Migration、正式Ticket、Ticket状態、領域README、`implementation-tasks/EXECUTION_ORDER.md`、要件、ADR、Runtimeは変更しない。

## 対象

- [x] 招待確認Codeに必要な生成方式、表示形式、entropy、10分期限、一回性、世代、試行上限との境界を正本から整理する
- [x] OAuth State、Application Session、Pairing CodeとPurpose、Digest Version、Key namespaceを分離する条件を確認する
- [x] Server側Key materialの所有・注入・rotation・失効境界と、Repository／DB／Log／Auditへ保存しない範囲を確認する
- [x] 正規化Email、Invite、Project、OAuth Identity、確認済みIdentityの結合規則と、受諾Transactionへ渡す最小結果を整理する
- [x] AWOP-02-06-D0が具体値を固定して開始できる推奨契約、未決定事項、決定Owner、必要な正式反映先を示す

## 対象外

- Confirmation Code、Invite、Membership、Auditの実装
- Schema／Migration、Test、API、Mail、UIの変更
- OAuth／Session／Pairingの既存PurposeやKeyをConfirmation Codeへ流用する変更
- 正式Ticket、要件、ADR、Decisionの修正または承認済み状態への変更
- Secret、Credential、Key material、実メールアドレスの生成・取得・記録

## 受け入れ条件

- [x] 推奨契約がPurpose分離、Digest Version、Key境界、Email／Identity結合を明示する
- [x] 既存方式から再利用できる実装原則と、再利用してはいけないSecret／Purpose／Recordを区別する
- [x] 10分期限、一回性、再発行世代、Project越境、古いVersionをfail-closedで扱える
- [x] 未決定値を推測で承認済みにせず、AWOP-02-06-D0をREADYにするための正式な次Actionを示す
- [x] Summary以外のRepository変更がない

## 検証

- [x] `rg`による要件、ADR、既存HMAC／Pairing境界、Ticket依存の照合
- [x] `git diff --check`
- [x] `git diff --name-only`でWrite Scope外の変更がないことを確認

## 実装メモ

変更禁止のreviewとして実行する。既存の暗号学的乱数、timing-safe比較、versioned digestの原則を評価してよいが、Confirmation Code専用のPurpose／Key／Record分離を省略しない。Summaryは`implementation-tasks/summaries/README.md`に従い、秘密値やRaw Logを記録しない。
