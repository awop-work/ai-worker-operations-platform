# AWOP-05-10-R74-W: Web全差分の統合と生成物除外

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：eaff6424194dd680e292f12e651e405155c3b426
- Integration target：origin/develop
- 優先度：P1
- 見積もり：1人日
- 対応要件：既存Web変更、R73、C19 R1/R2、親R74
- 依存：凍結した通常/Worker SourceとR73受入

## 目的

通常CheckoutのUI・auth me 401 redirect等とWorkerの質問回答・Repository Mapを失わず統合し、PR可能なSnapshotを作る。

## Write Scope

- `.gitignore`
- `next-env.d.ts`
- `AGENTS.md`
- `src/`
- `tests/`
- `package.json`
- `package-lock.json`
- `docs/validation/`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] 親R74のWeb ordinary/group Snapshot全差分を最新origin/developと3-way比較して統合。片方のファイル丸ごと上書きで他方の変更を失わない。replyPendingとunresolvedQuestionsを両立し、auth/me 401 redirect、help/navigation、R2 mapを保持する。
- [x] `npm run check`を最終統合Sourceで実行し成功。失敗は原因を局所修正して検証する。既存成功Evidenceを新Sourceの成功と取り違えない。
- [x] ビルド出力・tsbuildinfo・coverage・next-envと`tests/project-maps`内のattempt checksum/patch/handoffだけをignore。必要なTest/Fixture/Markdownは保持。tracked next-envはlocal実体を消さずCoordinatorへuntrackを依頼する。
- [x] Source/checksum、全入力pathの取り込み結果、検証結果をhandoff。Commit/Stage/Pushなし。

## 実装メモ

入力`acceptance-artifacts/pr-delivery-20261005/web/{ordinary,group}`。通常Checkoutread-only。最新baseファイルを保持し、source差分を各入力HEAD基準で3-way統合。既にbaseに同一変更がある場合は既反映と記録する。通常CheckoutのAGENTS変更を内容確認し指示保守差分も保持する。Protocol固定SHAはCoordinatorから後で渡す。それまで既存依存で可能な局所検証を継続する。

## 固定Protocol入力（Coordinator更新）

R74-P DONE。GitHub `awop-work/awop-protocol` のCommit `bf551f55de9784058ab1cfb4030791fc317d6617`をPush済み（PR #14）。`@awop/protocol`依存をこのSHAへ固定し、package-lockと導入packageを確認する。既存認証によるこのGitHub sourceの読取と既存差分に必要な通常npm依存取得は今回のPR依頼の範囲で許可済み。Secretを読まず、Remote変更はCoordinatorだけが行う。

## 最終確認への引継ぎ

Coordinatorがネットワーク制限外で正規npm installを成功させ、固定Protocolのlockfileと導入packageを更新済み。統合やinstallをやり直さず最終check/UI tests/buildとhandoff更新を行う。next-envをuntrackするため、生成next-env/.next/tsbuildinfoがないfresh checkout相当でもtypecheck入口が成立するか隔離したSourceで確認する。失敗する場合は既存package script内の最小修正を行い検証。ユーザーの起動済みサーバーやordinary checkoutは変更しない。

## Coordinator受入

固定Protocol依存・実差分・59入力のaccount・49 Sourceのhandoffを確認。最終check60件とnested451件、fresh source typecheck成功。handoffを永続ローカルfinalへ保持。最終Stageでnext-envをuntrackする。
