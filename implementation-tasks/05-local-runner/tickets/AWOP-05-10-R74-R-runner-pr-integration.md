# AWOP-05-10-R74-R: Runner全差分の統合と固定実行物準備

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- Integration target：origin/main
- 優先度：P1
- 見積もり：1人日
- 対応要件：既存Runner変更、R60/R65/R67/R70、親R74
- 依存：凍結通常/Worker Source、R70受入

## 目的

通常CheckoutのRunner設定・CUI・登録解除とWorkerのintake/path保護を統合し、再現可能な固定Runner入力を作る。

## Write Scope

- `.gitignore`
- `README.md`
- `docs/`
- `native/`
- `packaging/`
- `src/`
- `tests/`
- `package.json`
- `package-lock.json`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] 親R74 Runner ordinary/group全入力を最新origin/mainと3-way統合し、Merge済みのCLI bridge/task read fixes、アンインストール、AI設定とintake/security等の未Commit変更を保持。通常Checkoutを変更しない。
- [x] 生成物・ローカル配布物だけignore。typed fixture/source/native sourceと必要なTestは残す。
- [x] Protocol固定SHAをCoordinatorが提供した後、package/lockをそのSHAへ固定し、typecheck、unit、通常の安全なintegrationとBuild成功。署名・実AI・アプリ起動・ユーザー状態変更をしない。
- [x] CIで合成processとして利用可能なcompiled Runnerを作れる固定Source/Build手順、checksum、全入力path取込結果をhandoff。Commit/Stage/Pushなし。

## 実装メモ

入力`acceptance-artifacts/pr-delivery-20261005/runner/{ordinary,group}`。現在の通常CheckoutにはRemote Mainと同じ既Merge変更が多数あるため、新しい製品変更と数え直さない。sourceを入力HEAD基準で3-way比較する。Protocol SHA待ちだけで停止せず統合を進め、必要なら部分handoffする。R63/R67の未確認ACを虚偽完了にしない。

## 固定Protocol入力（Coordinator更新）

R74-P DONE。GitHub `awop-work/awop-protocol` のCommit `bf551f55de9784058ab1cfb4030791fc317d6617`をPush済み（PR #14）。`@awop/protocol`依存をこのSHAへ固定し、正規package-lockと導入したpackageを確認する。既存認証のGitHub読取と必要な通常npm依存の取得は利用者の今回のPR依頼の範囲で許可済み。秘密値を読んだり転載したりせず、Remote変更はCoordinatorだけが行う。

## attempt-01回収と最終検証

全100入力と最新Mainの6差分の統合、暫定71件成功を回収。旧Protocol固定依存の型検査失敗、socket EPERM、AppKit fixture実行失敗は未完了として残る。Source統合はやり直さず、上記固定SHAを正規依存へ導入して最終Unitと安全なintegration、Buildを行う。sandbox由来のlocal socket拒否は必要な検証Commandをrequire_escalatedで再実行する。全体testを成功と偽らずfail/skipを特定する。

利用者の現在の依頼は局所・回帰検証を含む。一時Directory・偽Serviceだけを使う既存AppKit fixtureは、インストール済みRunnerの起動・停止・登録変更と区別した検証として実行してよい。実アプリ・Keychain個人設定・既存LaunchAgentへ触れない。VM fixtureは安全なscopeと現行CI環境を確認し、環境要件のないsafe subsetを先に完了する。暫定local Protocol注入だけの成果を最終入力として渡さない。

## Coordinatorによる正規環境検証

固定Protocolの正規npm install・lock更新、型検査・test compile・native含むBuildがexit 0。最終unitは705件、704 pass、0 fail、署名配布物入力の任意1 skip。socketとAppKit初回設定・VM process検証の以前の環境失敗は解消。結合safe selectionは実行中で最終結果を追記する。Buildがdistを再生成したためdist/pr-integration-deliveryも再生成が必要。最終handoffでは入力Snapshot100件+Main6件の記録を復元し、現在の正規依存Sourceとcompiled Runnerのchecksumを永続ローカルhandoffに保持する。Source統合/既成功の型検査・全単体・Buildの再実行は不要。

## 最終handoff・残る1件

安全なintegration27件中26成功、0skip、R10 synthetic ingressのresource GateがDISABLEDで1件失敗。制限外でもcpu probeの成功が確立していない。既存テストの安全なresource probeを局所調査し、必要なら最小fixture修正（安全Gateを緩めない）を提示する。実VM/ユーザー状態へ触れず、環境能力の不足が確定した場合は正確な未確認Gateをhandoffへ明記。署名の任意skipは現在の非配布PRと区別。正規unit705/704/0/1skip・Build成功を再実行せず保持し、最終Source/checksumとcompiled fixture archiveを再生成する。最終archiveの永続引渡し先はacceptance-artifacts/pr-delivery-20261005/runner/final（Coordinatorが搬送）。

## Coordinator受入

最終差分・106入力・Protocol pin・unit成功と任意署名skipの区別・27件integration成功を確認。R10 fixtureのみcpuObservationMsを許容される5000msへ変更し、実制限の観測を要求する条件とproduction defaultsは維持。148 compiled fileが正規Buildと一致。最終source/compiled/checksum実体を永続handoffへ保持。実AI・Guest・署名配布やR63/R67の未確認受入は含めない。
