# AWOP-05-10-R74-CI: Control Plane PR #132のclass禁止Gate修正

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Publication Branch：delivery/local-changes-20261005
- Base commit：9247e23459eb393e674fb3375adb306ad70de5a0
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.2人日
- 対応要件：R74のPR引渡し、既存typed Error・class禁止規約
- 依存：R74-C DONE。PR #132 Head確認済み、Scope競合なし

## 目的

PR #132の通常checkを停止したRequestIntakeRejection classを既存のclass不要Error Constructorへ置換し、拒否判定を保持する。

## Write Scope

- `src/control-server/request/request-intake-result-ingress.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `docs/validation/pr-integration-handoff.md`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] class禁止チェックを緩めず、追跡済みSourceに対する正規check:no-classes:runが成功する。
- [x] 既存createErrorConstructorを再利用し、new構文、instanceof Error／RequestIntakeRejection、code三種類とoptional validation、拒否messageを保持する。RequestPlanControlのcatch分類が維持され、無関係なErrorを誤認しない。
- [x] 正規compile・関連Unit・型検査・lintが成功。変更前のclass Gate失敗を根拠に、変更後の正規出力を確認する。
- [x] checksumとhandoffを更新。通常Checkout、check対象選別、認可・safety・CI Secretは変更せず、Stage/Commit/Push/DBを実行しない。

## 対象外

チェックの無効化、class例外追加、全体再統合、公開・Merge・Deploy、Credential取得・Secret設定。

## 診断と検証分担

CI Run37296113390のcheckはclass Gateで停止。ファイルはローカル検証時untrackedのためgit ls-files --cached対象外だったが、PRに追跡されてCIで検出された。WorkerはError定義と既存Unitの最小変更だけ行い、検証対象を減らさない。既存Sourceの成功Evidenceは保持する。Coordinatorが変更された拒否境界に関係するR71専用schema DB31件を確認し、既存PR #132へCommit/Push後の通常CIを確認する。他の成功DB35件はSource不変なら再実行しない。

private Runner取得用AWOP_RUNNER_DEPLOY_KEY未設定は別の外部前提。今回の通常check失敗原因とは分けて記録し、DB CI成功を主張しない。

## Coordinator検証とPR追補

attempt 1回収済み。実差分は既存Error factory再利用と関連Unitだけで、catch・throw sitesは不変。正規compile/typecheck/lint、関連Unit26件成功。Coordinatorが追跡済みSourceのclass Gate 0件成功とmanifest157件のchecksum一致を確認。専用awop_test owned schemaでR71 DB31件全成功・0fail/0skip、cleanup完了。Source不変の他DB35件は前回Evidence保持。PR #132へ8e1f8dd2b6dfe43074d857456a4546e6f4c2abeeをPush済み。新Headの通常CI確認中。Runner読取Secret未設定は別の外部前提として残る。

Remote最終確認：PR #132 Head 8e1f8dd2のcheckはSUCCESS（2026-10-05 11:00 UTC）。class禁止Gate原因を解消。後段Critical DBはDemo fixture 1件（202期待/409実際）で失敗、専用intake Gateはprivate Runner取得の権限不足で未実行。この2件は当該class修正と区別し、別のIntegration follow-upで継続する。
