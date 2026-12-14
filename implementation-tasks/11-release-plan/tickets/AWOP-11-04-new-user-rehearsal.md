# AWOP-11-04: 新規macOS利用者のRehearsal

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：AC-19、AC-20、Release Readiness
- 依存：AWOP-05、AWOP-09

## 第1フェーズの終了（2026-12-14）

第1リリース向けの追加リハーサルは不要と判断して終了した。新規macOS利用者による実演習と所要時間は未測定のまま扱う。

## 目的

事前知識のないmacOS利用者が、参加から最初のTask実行まで完了できることを確認する。

## 対象

- [ ] 招待、Login、メール確認、Project参加を実行する
- [ ] Runner登録、Repository Binding、AVAILABLE切替を実行する
- [ ] Task受領、Codex実行、結果確認まで行う

## 対象外

- WindowsとLinux
- 自動Update

## 受け入れ条件

- [ ] 開発担当の口頭補助なしで完了できる
- [ ] 詰まった箇所を解除手順またはRunbookへ反映する
- [ ] 認証情報を画面共有やEvidenceへ残さない

## 検証

- [ ] 新規macOS User Accountでの実施
- [ ] 所要時間と失敗箇所の記録
- [ ] 修正後の再実施

## 実装メモ

既存画面と配布物をそのまま使って確認し、演習専用の導線は実装しない。

## Coordinator先行割当（2026-10-03）

依存するRunner／UIの基準実装とApp初回導入（AWOP-05-10-R7）はDONE。Candidateの再現Build・配布実体照合は未完了のため、実利用者による演習の前に、現行画面だけを使う手順・開始条件・記録欄を準備する。受入済みの実装を再開・再Dispatchしない。

- Group：`awop-release-readiness-20261003`
- 実行先：`spec`、Environment Profile：`none`
- Group Branch：`coordination/awop-10-32-runtime-audit-20261002`、Base：`2f9676caea05da37a86fd8d77de683d1321824dc`、統合先：`main`、担当：割当Worker
- Write ScopeはCandidate、Runbook、集約Report、Runner検証と非重複。既存差分を保持する。

AWOP-11-01の4 Runtime Source、R7親の受入記録、各所有Repositoryの利用者向けREADME／現行画面を読み、初見利用者が招待・Login・メール確認・参加、DMGからApp導入、Webで本人用Pairing CodeとServer URL取得、App登録、Binding／AVAILABLE、Task受領／既存Codex実行／結果確認を追える演習草案を作る。App導入にTerminalのinstall/register入力を要求しない。Code、Server URLの値、認証情報、メール・個人情報をEvidenceに転記しない。

開始条件として、固定Candidate／配布checksum／対応macOS・CPU、承認されたTester／専用Project・Repository、接続先の確定、Cleanupと保存先を示す。所要時間・失敗箇所・口頭補助・再実施の記録欄を用意し、未実測は空欄または未実施にする。一般利用者の手順へCoordinator内部CommandやRuntime Root、実装詳細を混ぜない。

今回は文書準備と参照確認だけ。実User Account作成・変更、招待送信、外部Login／メール／GitHub／AI接続、DB、実Runner登録・install・サービス・Keychain、製品Source変更は行わない。新しいTest／Tooling、Commit／Push／Merge／Deployは行わず、正式Ticket／SummaryはCoordinatorが更新する。新規macOS Userの実演習と測定は未実施のままpartialで返す。

## Write Scope

- `development/testing/new-user-rehearsal.md`

## Coordinator回収（2026-10-03）

Worker-2のpartial ReportとScope内の演習文書を確認して回収した。開始条件、現行DMG／AppとWeb本人Codeの導入、Binding／AVAILABLE、Taskから結果確認、時間・失敗・口頭補助・再実施・Cleanupの記録欄を準備した。新規macOS Userの実演習、外部Login／メール、Runner登録、Task実行は行っておらず、測定欄はNOT_RUN／未計測を維持する。Candidate／配布実体／環境とTesterの確定後に実施し、現時点ではIN_PROGRESSを維持する。
