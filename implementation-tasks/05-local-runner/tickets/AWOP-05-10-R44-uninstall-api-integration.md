# AWOP-05-10-R44: 自動アンインストール解除の実API結合受入

- 状態：DONE
- 所有Repository：ai-worker-operations-platform
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.2
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 入力Gate：R42 attempt-01とR43 attempt-01の局所実装完了Report。R42はDB fixture一箇所の修正中だがAPI本体とContractは固定済み
- 最終受入依存：AWOP-05-10-R42、AWOP-05-10-R43のAC検証済み差分

## 目的

Runnerの実自己解除adapter／アンインストールshellをControl Planeの実HTTP Route handler・認証・削除Use Caseと専用Test DBへ接続し、正常・通信失敗・応答紛失後再試行・ローカル削除の部分失敗後再試行を受入確認する。Handlerへのfetch portでRequest／Responseを渡す結合は許可するが、204を固定で返すServer mockでは代替しない。FixtureのLaunchAgent／Keychain／App移動は模擬portを使い、実ユーザーのアプリ・Keychain・Runner登録を操作しない。

## Write Scope

- `scripts/acceptance/runner-self-revocation.test.ts`
- `tsconfig.acceptance.json`（新harnessを型検査に含める最小設定）
- `implementation-tasks/acceptance-artifacts/runner-self-revocation/integration/`（私的証跡）

証跡PathはGit対象外の永続私的受入領域。harnessは上記scripts内にTypeScriptで書き、tsconfigで型検査に含める。検証結果は私的領域へ残す。正式Ticket／Summary・他Repositoryの実装・テストを編集しない。対象コードの実行先はRuntime RootのR42／R43のReportとassignment execution_targetで確認し、固定Group Branchを照合する。Runtimeを製品Dataや進捗正本には使わない。

Control Planeは既存dist/control-plane-testsの変換済みmodule、Runnerはtest:compile生成の.test-distのmoduleを動的importできる。Repository間のRuntime source importを製品へ追加しない。固定ローカル絶対Pathを成果や外部Evidenceへ保存しない。Rootは引数や環境注入で受ける。必要なTest User／Runnerを自分のrandom prefixで作り、終了時にそのDataだけをcleanupする。Schema変更・DB reset禁止。

## 検証分担

WorkerはharnessとFixtureを準備して型／差分／入力Guardを検証する。DB Credentialは読む・探す・取得する・Reportへ含めることを禁止し、Coordinatorが既存専用loopback awop_testへ秘密を非表示で注入してharnessを実行する。TEST_DATABASE_URL／RUN_DATABASE_INTEGRATIONがないときは未実行を明記する。既存DB Testが実証済みの全連携・競合・rollbackを重複実装せず、境界の接続と削除順序・再試行に絞る。

## 受け入れ条件

- [x] 実Runnerと実Route／DBの結合で204後のLocal削除とServer失効を確認する
- [x] 通信失敗ではLocalを保持、応答紛失後は再試行で完了し、失効Credentialで通常接続できない
- [x] Server解除後のLocal部分失敗でも再試行可能で、Fixture以外のData・Credential・アプリを変更しない
- [x] TypeScript harness・Guard・diff checkと実行証跡を保持し、未実施の署名配布／実ユーザーApp更新と区別する

## Coordinator準備

R42／R43の局所Reportを確認・回収済み。両Workerのコードは固定Contractに一致し、新Scopeは非重複。IDLE Workerの空きと安全なFixture限定を確認してREADY。

## attempt-01後の実結合修正

Coordinatorが展開済み専用awop_test設定とR42／R43の実Compiled Moduleを注入して実行。Guard・正常削除／全edge失効／他Runner保持・応答紛失とLocal部分失敗の再試行は成功。合計4件でpass3／fail1／skip0。失敗はcommunicationケースがstate/registration.jsonを保持する期待で、実装は通常認証への再利用を防ぐためBindingをstate/uninstall-pending.jsonへ退避しnormal registrationをclearする。製品実装を変更せず、pending内の同じBinding保持とnormal state不存在、Payload／Credential保持を検証する期待へ直す。元の三成功を保ったまま、局所型／Lint相当／diff／fixture Guardを確認。DB再実行はCoordinatorが行う。

R42のDB fixture修正は完了し、新6件と既存5件の実DBが11pass／fail0／skip0でDONEになっている。古い失敗Logを未解消扱いにしない。Workerのharness実装修正と局所検証が完了すればcompletedで返し、DBの最終再実行はCoordinatorへ引き渡す。

## Coordinator受入

attempt-01 partialとattempt-02 completedを回収。専用loopback awop_testと実Compiled Moduleを非公開設定で注入し、最終harnessが4pass／fail0／skip0。正常削除・全edge失効・他Runner保持、通信失敗時のpending Binding／Credential／Payload保持、応答紛失とLocal削除部分失敗の再試行を確認。result.jsonはpassed、証跡は永続私的領域に保持。harnessは型検査対象へ含め、Guard・diff成功。Fixture Root／自分のrandom prefixだけをcleanupし、実ユーザーDataやAppは変更していない。構造レビューで製品へのRepository間Importや汎用Frameworkがないことを確認。署名配布／User App更新は別作業で未実施。四ACを受入。
