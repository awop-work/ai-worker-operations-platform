# AWOP-05-10-R20: Runner導入画面のペーストを修正する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md のRunner導入、利用者のペースト不具合報告
- 依存：AWOP-05-10-R18（DONE）、AWOP-05-10-R19（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60`とR13・R15・R18受入済み差分

## 目的

Coordinatorがインストール済み0.1.9の空の接続先入力欄でペースト不成立を再現した。Native AppはNSApplicationの標準編集メニューを構成しておらず、表示メニューはApp名だけ。通常のAppKit responder chainを使って、接続先と登録コード欄で標準のペースト操作を可能にする。

## Worker担当

- Native起動に最小のApp／編集メニューを設け、標準のペースト（Cmd+V）・全選択など必要な編集ショートカットをfirst responderへ届ける。標準AppKit actionを使い、独自のClipboard読込、イベント全体の横取り、秘密入力のコピー制限解除を加えない。
- 接続先のNSTextFieldと登録コードのNSSecureTextFieldで編集とペーストが成立し、Secure入力の非表示を維持する。Install／登録／service起動とsystem CA引数は保持する。
- package.jsonとpackage-lock.jsonのVersionだけを0.1.10へ揃え、既存依存を保持する。型検査とNativeを含むBuild、必要な最小の回帰検証を行う。
- テストはTypeScriptから使い捨てSwift fixture等を組み立て、実メニューのshortcut／actionとresponderへのdispatchを確認する。実ユーザーのClipboardやKeychain、通常DB、登録コードを読まない。単なるSource文字列の一致を成功根拠にしない。新たな本体Sourceファイルは必要な場合だけとし、Scope追加が必要ならCoordinatorへ返す。

## Write Scope

- native/runner-onboarding.swift
- package.json
- package-lock.json
- tests/unit/runner-onboarding-edit-menu.test.ts

## Coordinator担当

Workerの実差分とEvidenceを確認し、通常Runnerへ増分を反映する。既存の固定Node入力とrelease toolingから0.1.10 unsigned配布物を生成し、Spec側 `implementation-tasks/acceptance-artifacts/AWOP-05-10-R20/unsigned` に保持する。既存のApple署名・公証承認を同じRunner修正の継続として適用する。送信対象は0.1.10のApp・同梱Node・必要ライブラリの公証ZIPで、既存Keychain認証を使用する。秘密鍵は送信せず、ローカル配布切替と既存App更新だけを行い、Staging・本番へ公開しない。署名・公証・DMG検証とローカル配布切替、署名済み実AppでのペーストをCoordinatorが確認する。実GUI確認には無害なURLと合成コードだけを使い、Install／登録を実行しない。

## 受け入れ条件

- [x] 接続先と登録コードの入力欄でCmd+Vと標準ペーストが機能する
- [x] Secure入力とsystem CA、既存導入・serviceの挙動を保つ
- [x] Versionが0.1.10で整合し、局所Test・型検査・Native Build・diff checkが成功する
- [x] 署名・公証済み0.1.10を永続保持し、ローカルの配布実体とmetadataを同version／checksumへ切替えて実取得を確認する

## 開始Gate

同じGroup BranchのR18／R19はDONE。対象のdirty差分は受入済みで、通常RunnerとWorker対象Sourceのbaseline一致を確認した。RuntimeはWorker割当とattempt結果だけに使う。Agent Sessionを再起動しない。実秘密情報・外部サービス・署名・公証・通常DB・Commit／Push／PRはWorkerの範囲外。

## Coordinator受入検証

Workerの4ファイル増分をレビューし、通常Runnerへ局所反映した。標準AppKitメニューとresponder配送を確認。型検査、11件の局所Test、Native Build、否定系の回帰検出が成功した。

永続引渡し先は `implementation-tasks/acceptance-artifacts/AWOP-05-10-R20/`。既存のApple承認とKeychain認証を再利用し、0.1.10の署名・公証・Gatekeeper・DMG検証が成功した。インストール済みAppを更新し、実GUIで両入力へのCmd+VとSecure伏字を確認した。合成コードは消去し、Install／登録は実行していない。HTTPS配布を200で取得し、sidecar・metadataとchecksum一致を確認した。旧0.1.9の配布2ファイルと更新用Appバックアップを削除し、R19受入済みDMGは保持した。

実行中Control Planeがbootstrap時に読む配布metadataは、既存make devの次回再起動で新Versionが反映される。インストール済みRunnerの修正は適用済み。Commit／Push／PRは未実施。
