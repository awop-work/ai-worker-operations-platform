# AWOP-11-02-C1: 固定Demo Sourceのローカル製品初期解析

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（AWOP-11-02の残範囲）
- 親チケット：[AWOP-11-02](./AWOP-11-02-demo-reset.md)
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.4、[12](../../../requirements/12-acceptance-scenarios.md) AC-09
- 依存：AWOP-11-02-C0 `DONE`、固定Demo Source Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58`、専用ローカル`awop_test`
- 所有Repository：`awop-control-plane`

## 目的

固定Demo Sourceから実Git解析で作ったDraftを、製品のProject初期状態と初期解析Routeへつなぎ、親Ticketのローカル受入に必要なEvidenceを得る。

## Write Scope

- `tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts`
- `tsconfig.control-plane-tests.json`（対象Testの型検査・Compile登録が必要な場合のみ）

製品Source、Schema、既存Test、仕様Repositoryの文書をWorkerは変更しない。Scope外の変更が必要なら、変更前に必要Pathと理由をReportする。

## 対象

- [x] 固定Commitを照合したローカルCloneを読み取り、Generic Git Analyzerで初期解析Draftを作る
- [x] 専用`awop_test`内の隔離Schemaで正式なローカルDEMO作成コマンドから管理者Membership、Map Version 0、自動化3設定ONを確認する
- [x] 認証済み初期解析Route、Runner Command／Result、Draft確認の既存製品経路へ実解析結果を渡し、Map Versionの進行を確認する
- [x] 二つ目のProjectの初期状態へ前ProjectのTask／Mapが混入しないことを確認する

## 対象外

- GitHub／Stagingへの接続・変更、Demo RemoteのBranch／PR削除、Deploy
- 一般Task受領のRelease Gate、AWOP-11-05の三回連続Demo
- Demo専用の認可迂回、DB本文やSource本文のEvidence出力

## 受け入れ条件

- [x] 固定Demo Commitの実Git解析結果が、合成Draftへ置き換えられず製品の初期解析経路を通る
- [x] 作成Projectの管理者Membership、Map Version 0、確認後のMap Version進行、二回目Projectへの非混入を隔離DBで確認できる
- [x] Testは自身が作成したSchemaだけを片付け、秘密値・ローカル絶対Path・Source本文を出力しない

## 検証

- [x] 対象Integration Testを非Skipで1回成功させる
- [x] 対象Testの型検査と`git diff --check`

## Coordinator開始確認（2026-09-30）

AWOP-11-02-C0は`DONE`。固定Demo Commitは非公開Remoteから読み取りCloneして一致を確認した。試験入力は環境変数`AWOP_11_02_C1_DEMO_SOURCE_PATH`で渡し、Cloneへ書き込まない。PathそのものをResult／Errorへ出力しないこと。Control Planeの既存Project作成Testと初期解析Testは、専用`awop_test`の隔離Schemaで各1件成功した。Control PlaneとRunnerの製品Generic Analyzerは同じ固定Commitから各19件の変更候補を作り、未対応形式・未確定項目は0件だった。ただしこの個別結果だけでは同一Projectの製品経路を通したEvidenceにならない。既成功Testを繰り返さず、両境界の接続だけを最小のTestで確認する。

この子Ticketはローカル製品経路を扱う。親の別端末再生成、Demo RemoteのBranch／PR／Artifact後片付けはCoordinatorが別に受入判定する。実Staging三回DemoはAWOP-11-05の条件であり、ここには含めない。

## Coordinator受入確認（2026-09-30）

Worker attempt 1・2のReportと実差分を確認した。固定CommitのGeneric Git解析結果19件を、二つの隔離Projectのうち一つで認証済み初期解析RouteからRunner Command／Result、Draft提出・確認へ渡すIntegration Testを追加した。対象Testは専用ローカル`awop_test`で非Skip実行し、1件成功・失敗0・Skip0。Map Versionは対象Projectで0→1、別Projectで0のまま、後者のTask・Map Versionは0件だった。試験後の専用Schema残存は0件。型検査、対象Lint、`git diff --check`も成功した。製品Sourceの変更はC0の受入済み修正だけで、この子TicketはTestと型検査登録のみ。親の別端末再生成とRemote後片付けは別途判定する。

## PR #119レビュー修正の受入（2026-09-30）

上節は当初の実装記録である。DEMO作成時のB-05契約と実行Evidenceの修正は正式追補[AWOP-11-02-R2](./AWOP-11-02-R2-demo-creation-and-acceptance.md)で扱う。製品Source・運用コマンド・CI・Runbookの追加ScopeはR2に明記し、当初のWorker Scopeを事後的に拡張しない。

正式受入Testは固定Demo Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58` の読み取りCloneを照合し、ローカルDEMO作成コマンド、認証済み初期解析、Runner Command／Result、Draft提出・確認を通す。Node 24と隔離`awop_test`でこの固定CommitのTest、および別ファイルの合成Source回帰Testが計2 pass、0 fail、0 skipとなった。両Testは同じ製品経路Helperを使うが、CIの合成Source回帰成功は固定Demo Commitの受入Evidenceへ代用しない。
