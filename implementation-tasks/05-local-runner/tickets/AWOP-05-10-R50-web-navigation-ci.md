# AWOP-05-10-R50: Project構成ナビゲーションのCI検証を現行表示へ整合

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- 依存：AWOP-05-10-R47（DONE）
- 対応要件：requirements/09-interface-and-artifacts.md、全差分PR反映依頼
- 見積もり：0.5人日

## 目的

PR #36 Head bafb780のCIで既存 `tests/project-navigation-label.test.ts` が失敗。初期loading中のナビゲーションを即座にlinkとして検索してundefinedとなる。R47のSkeleton表示を保持し、読込後の「プロジェクト構成」linkと読込中表示を実際のUI状態で検証する。製品の仕様・表示変更は行わない。

## Write Scope

- `tests/project-navigation-label.test.ts`

既存render harnessと関連Testは読み取りで参照。追加Pathが不可欠ならCoordinatorへ返す。

## 受け入れ条件

- [x] 読込中と読込完了後を区別し、正しいhrefとラベルの回帰検証を維持する。assert削除による単なる成功化をしない
- [x] 元失敗を再現し、修正後の対象Test、通常npm run check、diff checkが成功
- [x] 既存UI・通常Checkout・他者差分を変更せず秘密情報や生成物を含めない

## READY判定・制約

R47受入済み。Worker-3 IDLE、他WorkerのSpec監査とRunner差分に非重複。対象CI失敗の修正は既存PR反映依頼に含む。Workerの外部接続・DB操作・Commit・Pushは禁止。最新CIはCoordinatorが確認する。

## Coordinator受入

attempt-01回収済み。差分は指定Test一件のみ。読込中Skeletonと読込完了後の正しいhref・ラベルを検査し、既存回帰assertを保持。元失敗再現、対象52件とnpm run checkのLint・型検査・全通常Test・Production Build、diff check成功。製品コード変更なし。
