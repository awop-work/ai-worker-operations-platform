# AWOP-05-10-F2: C1用Credential／child境界Synthetic Fixture

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C1前提整備。親の標準工数外）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-03、AWOP-05-08、AWOP-05-10-C0、B-06
- Group：AWOP-05-10-fixture
- Integration target：同一Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`

## 目的

AWOP-05-10-C1の実機試験を準備・再現するため、実UserのKeychain、Git credential helper／store、SSH agentへ接続しないRunner側のSynthetic Credential／child境界Fixtureを提供する。これは実macOSのOS強制拒否を証明するものではなく、C1の状態遷移・redaction・child継承の安全な準備確認と、実機で未成立となった場合の`NOT_MEASURED`／`RELEASE_BLOCKER`判定を支える。

## 対象

- [ ] 既存のRunner Credential、child process、redaction、状態遷移の契約を再利用し、C1から明示的に選択できるTest-only Fixtureを作る
- [ ] macOS Keychain、Git credential helper／store、SSH agent、利用者の`HOME`、既存Socket、外部Network、実Credentialを参照せず、固定された不在／拒否応答だけを返す
- [ ] Host→child→grandchildへ許可した安全な値だけが継承され、Credential、Token、Private Key、禁止環境変数、ローカル絶対Pathが継承・返却・保存されないことを確認できる
- [ ] Keychain、Git helper、Git store、SSH agentを個別の固定理由Codeで判定し、総合`PASS`へ隠蔽しない
- [ ] 実機OS境界とSynthetic結果を混同しないEvidence形式を提供し、SyntheticだけではC1の実機ACを完了扱いにできないことを明記する

## 対象外

- `native/`、Production Credential Store、Keychain bridge、Runner transport、LaunchAgent、配布・署名・notarizationの変更
- 実Keychain、既存Git／SSH設定、既存Agent Socket、外部Service、利用者Dataへの接続
- 実macOS OS強制境界の証明、AWOPSandboxHostの変更、実機試験の実行
- AWOP-05-10-C1のTicket状態変更、C1 Runbook／Test、Control Plane Fixture

## 受け入れ条件

- [ ] 固定FixtureがKeychain、Git credential helper、Git credential store、SSH agentの4境界を個別に`DENIED`／`NOT_MEASURED`として返し、実Credential値を生成・保存・出力しない
- [ ] child／grandchildの継承結果が安全な状態・理由Codeだけで、Credential値、Token、Private Key、`HOME`、`GIT_ASKPASS`、`SSH_AUTH_SOCK`等の禁止値、Raw Log、絶対Pathを含まない
- [ ] Fixtureは明示的なTest-only入力なしに有効化されず、実OS試験の`PASS`やProduction Runnerの`ENABLED`へ変換できない
- [ ] Attempt単位の初期化・Cleanup、例外・Timeout時のfail-closed、redactionを確認できる
- [ ] Fixture固有のUnit Test、対象Typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [ ] FixtureのUnit Test：4 Credential境界、child継承、redaction、禁止入力、例外・Timeout、Cleanup
- [ ] 変更PathのRunner Typecheckと対象Lint
- [ ] 実Keychain、Git credential、SSH agent、外部Networkへ接続しないことの静的検証またはTest
- [ ] `git diff --check`

## Write Scope

- `tests/fixtures/awop-05-10-credential-boundary/`（新規、C1専用のSynthetic Fixtureだけ）
- `tests/unit/awop-05-10-credential-boundary-fixture.test.ts`
- `docs/dev/awop-05-10-credential-boundary-fixture.md`

Formal Ticket、`requirements/`、`implementation-tasks/`、Production Source、`native/`、Package、共有設定、既存Test、外部Host Repositoryは変更しない。既存契約だけで安全なFixtureを作れない場合は、本番実装や実Keychain接続を追加せず、必要な契約と不足範囲を`partial` ReportでCoordinatorへ返す。
