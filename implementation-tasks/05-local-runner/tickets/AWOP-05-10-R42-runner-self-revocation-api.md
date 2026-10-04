# AWOP-05-10-R42: アンインストール用Runner自己登録解除API

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- Group Branch：coordination/runner-setup-copy-20261002
- 見積もり：2人日
- Integration target：develop
- 対応要件：requirements/05-local-runner.md 8.2、利用者のアンインストール時自動解除依頼
- 依存：AWOP-05-10-R26（DONE）、AWOP-05-10-R40（DONE）

## 目的・固定Contract

Webへ移動せずRunnerアプリのアンインストールで自己登録と全Project／Repository連携を失効する。POST `/api/runner/v1/unregister`。HTTPS、Authorization Bearerに対象Device Credential、JSON bodyは `{runnerId, restoreGeneration}` の二項目のみ。正常204 bodyなし、入力不正400、認証失敗401、予期しない失敗503、no-store。既存ProtocolのID／generation parserとDevice Credential認証・HMACを再利用する。Cookie SessionをNativeへ持ち込まず、他Runner ID・Origin不一致・旧generation・ACTIVE Runnerに対する旧／PREPARED／期限切れCredentialを拒否する。

現Runnerをロックし、認証確認とRunner・全Credential・Session・Project／Repository Bindingの失効を同一Transactionで行う。既存削除と同じ履歴保持・一覧除外を保ち、二重実装を最小の共有内部関数で避ける。

応答紛失後の再試行は重要。対象Runnerが既にREVOKEDで、全利用可能edgeが失効済みの場合に限り、同じRunner／Originに属する保存済みCredential digest照合と現generation確認で204の読み取り専用完了確認を許可する。失効Credentialを通常認証へ復活させず、ACTIVE Runnerや他Runnerへこの例外を使えない。確認不能は成功にしない。Schema／Migration／新Package不要。原子的失効が不十分ならScope変更をCoordinatorへ返す。

## Write Scope

- `src/app/api/runner/v1/unregister/`
- `src/control-server/runner-transport/runner-registration-removal.ts`
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `tests/unit/runner-self-revocation.test.ts`
- `tests/integration/runner-self-revocation.test.ts`
- `tests/unit/runner-registration-removal.test.ts`（既存共有処理の回帰だけ）
- `tsconfig.control-plane-tests.json`
- `.github/workflows/ci.yml`（必須DB Gate接続だけ）

他Repository・通常Checkout・他者差分・実ユーザーData・秘密・外部接続・Commit／Pushは操作しない。

## 受け入れ条件

- [x] Device認証・HTTPS・Origin・generation・所有対象を確認し、他Runner・不正Credentialを副作用なく拒否する
- [x] 原子的失効で全連携を解除し、履歴／他Runnerを保持。実DBで認証・rotation／二重解除の競合、途中失敗rollbackを確認する
- [x] 応答紛失後の再試行は失効完了確認だけを許し、旧CredentialによるACTIVE Runner削除や再利用を拒否する
- [x] 対象Test・型検査・Lint・diff check成功。必須実DB Gateはskipで受入しない

## 検証分担・準備

依存DONE、固定HTTP Contract、既存Worktree Scopeの競合なし、Worker IDLEを確認してREADY。WorkerはUnit／対象型・Lintと専用DB Testを実装する。DB GateはCoordinatorが専用loopback Test DBに秘密値を非表示で注入して確認し、開発DBをResetしない。未実行DB GateはReportへ明記。最終全体回帰は統合Snapshot／PR CI。

## attempt-01後の必須DB修正

Coordinatorが専用loopback awop_testで新Integration 6件と既存Web削除5件を実行。合計11件、pass10／fail1／skip0。新Test「Old, PREPARED, expired and foreign-Origin credentials cannot remove an active Runner」でPREPAREDへのfixture更新がrotationHandle=nullのままになり、既存runner_device_credentials_state_checkに違反する。Schema／制約は変更せず、各不正CredentialケースがDB制約を満たす正当な状態のfixtureで認証拒否を実証するよう修正する。既存の成功10件は同Snapshotで繰り返さず、修正ケースの局所確認と型検査／Lint／diffを行う。DBの再実行はCoordinatorが担当する。秘密値やRaw Logは参照・Reportへ転載しない。

## Coordinator受入

attempt-01／02 Reportを確認・回収。既存Web削除と原子的失効・Serializable conflict限定retryを共有し、失効済みRunnerのdigest照合は非変異の完了確認に限定され、通常Device認証へ戻らないことを差分と利用経路で確認。Routeは既存Production依存を取得し、固定Contractのみに接続。Unit15件・型検査・対象Lint成功。専用loopback awop_testで新DB6件＋既存Web削除5件の合計11件pass／fail0／skip0を確認。全Project edge、rollback、Session／Credential rotation競合、不正Credential、応答紛失後の読み取り専用確認を実証。Schema／Migration変更なし。私的証跡はacceptance-artifacts/runner-self-revocationへ保持。四ACを受入し、Runnerとの結合と最終全体CIはR43／R44で確認する。
