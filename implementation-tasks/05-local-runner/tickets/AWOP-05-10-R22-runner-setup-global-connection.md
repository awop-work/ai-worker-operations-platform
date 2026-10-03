# AWOP-05-10-R22: 導入手順の接続成功をRunner共通の状態で判定する

- 状態：DONE
- 優先度：P1
- 見積もり：0.25人日
- 対応要件：requirements/05-local-runner.md の複数Project・Repository共用、利用者によるR21表示の訂正
- 依存：AWOP-05-10-R21（DONE）
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base：main `ba687ac` とR21までの受入差分

## 目的

Runnerは1台を複数Project・Repositoryで共用する。導入手順で知りたいのはRunnerアプリがAWOPに接続できたかであり、Project bindingではない。R21は既存DTOのprojectConnectionを判定へ混ぜたため、オンラインのRunnerにも「このプロジェクトには未接続」と表示した。利用者の訂正に沿って、導入成功をRunnerの共通接続状態だけで表示する。

## 実装

- runnerConnectionResultからprojectConnectionによる分岐を削除する。AVAILABLE／PAUSEDかつ再接続中でないRunnerはProject bindingに関係なく「接続成功」。PAUSEDは受付停止であり接続失敗ではない。
- 「このプロジェクトには未接続」「AWOPへの接続は完了しています」の余分な文言を導入手順から削除する。
- OFFLINE／再接続中、ゼロ台、確認中、API取得失敗／unavailableの表示と次操作、Runner名の併記、手動更新とaria-liveを保持する。
- 個人Runner APIのProject scopeは既存の認可・取得コンテキストとして保持する。DTO、API、Server Reader、Project bindingの仕組み、他のRunner設定画面は変更しない。
- 既存interaction TestのCONNECTED／NOT_CONNECTED双方に対するAVAILABLE／PAUSEDの成功期待値を更新する。OFFLINEはbindingによらず切断として維持する。新規の重複Testや抽象化は不要。

## Write Scope

- src/app/runner/setup/RunnerSetupActions.tsx
- tests/runner-setup/interaction.integration.test.ts

## 開始Gate

R21はDONEで固定WorkerはIDLE。Worker Worktreeのdirty差分は受入済み。通常WebのLoadingSkeleton差分は別所有者のため保持し、Coordinatorは今回の増分だけを反映する。R21の利用者訂正であり同じ承認済み表示方針の修正。Session再起動、Commit／Push／PR、外部接続、登録／状態変更は不要。

## 受け入れ条件

- [x] Project bindingに関係なくオンラインRunnerは「Runner名：接続成功」と表示され、不要なProject未接続・AWOP接続完了の補足がない
- [x] OFFLINE／再接続・ゼロ台・確認中・取得失敗・手動更新と既存の認可コンテキストを保持する
- [x] 局所interaction Test・型検査・対象Lint・diff checkが成功する
- [x] Coordinatorが増分とACを確認し、通常Webへ局所反映してLoadingSkeleton差分を保持する

R21の表示Componentを簡素化する小さな修正。AWOP Web UI、React Quality、TypeScript、choose-effective-testsの該当範囲を使う。Routing／Server境界は変更せず、全Build・全体Testの重複は不要。GUI操作は前回timeoutのため、自動検証と差分を必須Evidenceとし、利用可能なら実画面も確認する。

## Coordinator受入検証

本体のProject binding分岐3行削除と、既存Testの名前・2期待値変更だけを確認した。AVAILABLE／PAUSEDのCONNECTED／NOT_CONNECTED双方が成功し、OFFLINEは切断になる。Workerの局所10Test・型検査・対象Lint・diff check成功。通常Webの開始baselineを確認して2ファイルの増分だけを反映し、既存LoadingSkeleton差分と他者変更を保持した。通常Webの結果表示からprojectConnection分岐が消え、TestファイルがWorker最終Snapshotと一致することを確認した。

API、resource、認可コンテキスト、CSS、登録操作、Project binding自体は変更していない。不要な分岐削除のみで構造改善の追加は不要。既存GUI操作timeoutにより今回の実画面は未確認。Commit／Push／PRは未実施。
