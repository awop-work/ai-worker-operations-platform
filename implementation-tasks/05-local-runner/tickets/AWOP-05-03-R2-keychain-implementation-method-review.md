# AWOP-05-03-R2: Keychain実装方式Gateレビュー

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（レビュー）
- 種別：設計Gateレビュー
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D0、AWOP-05-03-R1、AWOP-05-01-P5、AWOP-13-17

## 目的

AWOP-05-03-D1の開始前に、既存依存またはmacOS標準機能で、Credential値をprocess argv、環境変数、Log、Error、一時Fileへ渡さず、D0のexact identity、single-match、atomic replace、署名済みRunner Host限定Policyを実現できる最小Keychain Adapter方式を選定する。

## Write Scope

- `implementation-tasks/summaries/AWOP-05-03-R2/`のうち担当Workerが本Ticket用に新規作成するSummary 1件だけ

Product Source、Test、Schema、Migration、Package、正式Ticket、要件、ADR、Decision、Runtimeは変更しない。新規Packageの取得・導入、外部Service接続、実Keychain itemの作成／読取り／更新／削除、`security` CLIによる実Credential操作は行わない。

## 対象

- [x] Repositoryの既存依存、Node.js標準機能、macOS標準のKeychain呼出し候補を棚卸しする
- [x] `security` CLI、Native helper／bridge、既存Library候補について、Credentialの入力経路、argv／環境／stdout／stderr露出、Error安全化、atomic replace、exact query、ACL／code-signing制約を比較する
- [x] D0のCredential値をJavaScript Stringとして長時間保持・複製しない境界と、Adapterへ渡す最小型を提案する
- [x] 新規依存なしで安全に成立する場合は、実装方式、固定Executable／API、Process境界、失敗分類、D1 Write ScopeとUnit Test seamを具体化する
- [x] 成立しない場合は、安全要件を弱めず、必要な最小Native bridge／Libraryの責務、License／保守性／配布・署名影響、追加承認項目を候補として示す
- [x] 実macOS EvidenceをD3へ残し、合成Testやhelp出力を実機成功Evidenceへ昇格させない

## 対象外

- 実Keychain CRUD、Credential生成、OS権限変更、Code Signing、notarization
- Package install、Download、Network、GitHub／外部Registry参照
- D1 Product実装、D2 lifecycle、D3実機試験

## 受け入れ条件

- [x] 推奨方式がD0のidentity／policy／非開示契約を弱めない
- [x] Credentialがprocess argv、環境変数、Log、Error、Audit、一時Fileへ現れない経路を説明できる
- [x] save／get／atomic replace／delete、duplicate／multiple、locked／missing／denied／cleanup failureをD1でTestできる境界がある
- [x] 新規PackageまたはNative helperが必要なら、無断導入せず追加承認と配布影響を明示する
- [x] D1をREADYにする条件とD3へ残す実macOS Gateが分離されている

## 検証

- [x] `rg`による既存Dependency、Keychain関連Source／Ticket／ADR／Summaryの照合
- [x] 利用可能な標準Command／APIはhelp／version／存在確認だけを行い、実Keychainへ接続しない
- [x] Summaryが1件だけで、Credential、Key material、Secret、ローカル絶対Path、raw OS Errorを含まないことを確認
- [x] `git diff --check`
- [x] `git diff --name-only`でWrite Scope外の変更がないことを確認

## 実装メモ

レビュー結果だけでProduction Keychain境界やB-06 Release Gateを成立済みにしない。安全な既存方式がない場合は`BLOCKED`へ直行せず、D1の開始条件となる追加Decisionと最小候補を明示してCoordinatorへ返す。
