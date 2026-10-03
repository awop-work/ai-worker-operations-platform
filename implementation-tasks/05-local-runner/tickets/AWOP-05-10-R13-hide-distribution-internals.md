# AWOP-05-10-R13: 配布物の内部Fileを隠し、接続先の取得元をアプリで案内する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md 8.1・8.2、利用者のbin／JSON非表示とServer URLを知らずに初回設定できるようにする依頼
- 依存：AWOP-05-10-R7-C3（DONE）、AWOP-05-10-R7-C7（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60`

## 目的と方針

DMGを開いた初回利用者に、操作対象のAWOP Runner.appとApplicationsへの導線だけを通常のFinder表示で見せる。現状のbinとRELEASE-MANIFEST.jsonはCLI・配布検証に必要なので削除せず、macOSの非表示属性をDMG用payloadの2対象へ付ける。Source distributionやApp内部のRuntime、Manifest、署名構成は維持する。Finderの「隠しFileを表示」が有効な場合まで隠すことは要求しない。

Native初回設定では、接続先を利用者が調べたり推測したりせず、AWOPの「Runnerの導入手順」で「登録コードを発行」すると表示される値をコピーして貼り付ける、と日本語で案内する。入力欄は「接続先（Server URL）」「登録コード（Pairing code）」とする。固定URLのplaceholderを取得元が分かる案内へ変える。説明が折返して読めるよう必要な範囲でframeを調整し、重なりを避ける。英語の実ボタン名Install and connectは今回維持する。

## Write Scope

- packaging/release.ts
- tests/unit/awop-05-10-r7-dmg-distribution.test.ts
- native/runner-onboarding.swift
- tests/unit/runner-release-entrypoint.test.ts

## 対象外

外部接続、署名・notarization・Releaseの作成／公開、本番配布物の差替え、既存Downloadの削除、App内部Fileや利用者Dataの削除、登録API、Protocol、認証／認可、HTTPS制限、Keychain、deep link、自動登録、既定接続先の決め打ち、他Native画面の全面翻訳。

## 受け入れ条件

- [x] DMG payloadのbinとRELEASE-MANIFEST.jsonが通常のmacOS Finderでは非表示となり、AWOP Runner.appとApplications導線は可視のままである
- [x] Source distributionは変化せず、内部File・CLI symlink・Manifest内容・Appコピーと既存検証経路を維持する
- [x] 非表示処理が失敗した場合に成功扱いしない。App bundle内容を改変しない
- [x] 初回アプリの案内と2入力欄で、Webの導入手順から何を取得・貼付けするか分かり、固定Server URLの推測を要求しない
- [x] 型検査、対象配布／入口Test、Native compile、diff checkが成功する
- [x] macOSの実payloadで非表示属性を確認し、可能なら一時DMGのmount後も属性・導線保持を確認する。正式署名済み配布検証とFixture検証は区別して報告する

## Worker条件

製品変更はWorkerのみ。awop-typescript、choose-effective-testsと実行先AGENTSに従う。File flag変更の回帰はmacOSの実属性を使い、sourceとpayloadの違い、symlink保持、App側の可視性を対象Testで確認する。必要なNative Buildは既存Commandを使う。署名素材・認証情報・登録コード・Raw Log・ローカル絶対PathをReportに載せない。Git書込み・Commit／Push／外部接続は行わない。既存のユーザーRunnerアプリへ起動・登録操作をしない。

## Coordinator受入確認

3対象Fileの実差分と型検査・再compileした対象Test 11件（skipなし）・Native compileのEvidenceを確認。Coordinatorの合成Fixtureも型検査し、修正したprepareRunnerDmgPayloadから一時DMGを作成・読取専用mountしてbin／Manifestのhidden属性、App／Applicationsの可視性、Manifest内容・CLI symlink・source属性保持を確認した。一時DMGとmountは後片付け済み。正式署名・notarization・既存配布物の再生成／差替え、実アプリの起動／登録は未実施。通常Runner Checkoutへ同一差分を確認用Branchで統合した。
