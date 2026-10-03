# AWOP-05-10-R18: RunnerがMacの信頼済み証明書を使う

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md のHTTPS通信、利用者のローカルHTTPSでの登録依頼
- 依存：AWOP-05-10-R15（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60`とR13・R15受入済み未Commit差分

## 目的と動作

利用者はmkcertのローカルCAをMacへ信頼登録し、公開証明書はCoordinatorのSSL検証に成功した。配布RunnerのNode.js 24.14.0もMacの既存の信頼設定を使い、ローカルHTTPSへ接続できるようにする。HTTP許可、TLS検証無効化、特定のCAやPathの埋込み、秘密鍵・CAの同梱を追加しない。

- Native hostがNodeへexecする際、script Pathより前にNodeの `--use-system-ca` を渡す。App経由の登録・service開始などのNode subprocessも同じ信頼設定を使う。
- ユーザーのMacで信頼済みのCAをNodeの標準CAと併用する。未信頼証明書と不一致HostのTLS拒否を保持する。
- 既存のCLI引数転送、GUI、service、R13／R15の受入済み差分を保持する。環境変数やCA設定をMac全体へ追加しない。
- 別の配布物として識別するためpackage.json／package-lock.jsonを0.1.9へ進める。署名・公証・実配布はCoordinatorが別途扱う。

## Write Scope

- native/runner-host.swift
- native/runner-onboarding.swift
- package.json
- package-lock.json
- tests/unit/runner-system-certificate-trust.test.ts

## 対象外

HTTP例外、公開Protocol変更、署名・公証・Install・既存Runner登録、通常Keychainの資格情報操作、TLS拒否解除、外部接続、Commit／Push。実CA・秘密鍵・環境変数の値をReportへ含めない。

## 受け入れ条件

- [x] Native hostとAppのNode起動でsystem CAを使い、既存引数転送を保つ
- [x] HTTPSと通常の証明書検証を維持し、CA・秘密鍵の同梱やMac全体の設定変更を加えない
- [x] 0.1.9のVersionが整合し、R13／R15の受入済み変更を保持する
- [x] 型検査・Native Build・必要な局所検証・diff checkが成功する

## Worker検証

choose-effective-testsの指針に従う。TS Sourceは既存Buildで検査し、Native Buildを実行する。使い捨てApp Layoutでfake Nodeにhostの転送引数を記録させるなど、文字列をSourceから検索するだけではない最小の検証を選ぶ。AppのGUIはNative compileとCoordinatorの実配布確認で補う。手書きFixtureはTypeScript、秘密値は合成だけを使う。全体TestやVM Host Buildの不要な反復は避ける。

## 開始Gate

全WorkerはIDLE。Runner Worktreeは既存Group Branchでdirty5ファイルはR13・R15の受入済み差分。R17はSpec toolingだけでScope非重複。Node 24.14.0のsystem CA対応は公式資料とローカルCLIで確認可能。実OS信頼と配布物検証はCoordinatorが担当する。

## Coordinator受入確認

Reportと5Fileの実差分、Native Hostの実コンパイル／fake Nodeの引数転送Test、型検査、Version一致、diff checkを確認した。Macの公開証明書のSSL信頼検証に成功し、固定Node 24.14.0をsandbox外で `--use-system-ca` により起動して同じ発行CAが信頼集合に含まれることを確認した。証明書検証の無効化、CA／秘密鍵の同梱、OS全体設定の変更はない。

通常Runnerの4つの既存Fileが開始時baselineと一致することを確認し、新Testを含むR18増分だけを反映した。既存R13／R15の差分を保持し、統合後diff check成功。0.1.9の配布物生成・署名・公証・ローカル配布切替は別Ticketで追跡し、ユーザー向けの配布完了とは扱わない。
