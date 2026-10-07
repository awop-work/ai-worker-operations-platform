# AWOP-09-19-C19-R9-D: Evidence接続のRunner反映候補準備

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R9、2026-10-07利用者の反映完了指示
- 対応AC：親R9の反映完了条件
- 依存：AWOP-09-19-C19-R9-P、AWOP-09-19-C19-R9-R、AWOP-09-19-C19-R9-C（すべてDONE）

## 目的

Installed Runner 0.1.39の既存修正を保持した0.1.40のローカル配布候補を準備し、Coordinatorの署名・公証・更新工程へ渡す。

## Write Scope

- `dist/r9-reflection/` 配下のみ。隔離TypeScript Source、必要Test、依存、compile、unsigned配布物、型検査対象の更新helper、sanitized HANDOFFとchecksums。

## 入力と作業

- 仕様Repositoryのacceptance-artifacts/AWOP-09-19-C19-R10/source-0.1.39を読み取り専用の基準Sourceとする。対応signed-0.1.39配布物とInstalled App0.1.39を保全する。R3/R6/R7/R10の既存修正を欠落させない。
- 基準SourceをScope内へ隔離コピーし、受入済みR9-Rのsrc/runtime/request-intake-conversation.tsと対応unit testのみ反映する。ローカルProtocol packageのdist/runner-api/request-intake-contract.jsとd.ts（存在する対応mapも）を受入済みR9-Pから反映する。他のProtocol moduleは維持する。依存リンクが旧入力のnode_modulesを指す場合は候補専用依存を用意して旧Artifactや共有node_modulesを書き換えない。
- 候補のpackage/lock root versionだけ0.1.40へ合わせる。必要なTS compileとtypecheck、変更されたprovider入力境界と既存更新経路の最小検証を行う。成功済みR9全体TestやDBを反復しない。
- 現在Installed/signed0.1.39のNode runtimeとmanifestのarchive provenanceを再利用し、offlineで既存official packagerのverified unsigned配布物を生成する。ネットワーク取得、compiled-only overlay、旧App改変を行わない。Native変更なしなら対応する既存Native入力を保持し必要理由を記録する。
- Source、依存Protocol、配布modulesの一致と、0.1.39比でR9に必要な差分だけであることを確認する。既存installation composition/updateを使う0.1.39→0.1.40手順を具体化する。更新helperが必要なら既存R10 helperを最小変更してTS型検査へ含める。新State schemaやCredential改変を追加しない。

## 対象外

Workerによる通常checkout反映、署名・Apple送信、公証、実App更新・起動・登録操作、外部AI/GitHub、Commit/Push、配布URL更新。これらはCoordinator工程で、無署名準備を反映完了とはしない。

## 受け入れ条件

- [x] Installed0.1.39のR10等既存挙動を保持した隔離TS候補0.1.40を準備し、R9限定差分と依存入力を明示する。
- [x] 型検査・compile、変更境界の局所検証とofficial unsigned verifyが成功する。
- [x] unsigned成果物とSourceをCoordinatorがacceptance-artifacts/AWOP-09-19-C19-R9-Dへ保持でき、checksumsと既存署名/更新の具体的なsanitized handoffを渡す。

## 検証

- [x] 変更したSnapshotの必要局所検証を実行し、旧成功Evidenceを再利用する。署名/公証/Installed更新はCoordinatorの親Gateとして未実行を正確に記録する。

## Gate

入力と依存を確認してREADYへ昇格後、runnerへdispatchする。製品主実装は追加しない。既存Source、並行差分、旧成果物を保持する。外部操作の許可をTicket自体から推定しない。

## Coordinator候補確認

attempt-01の実体をacceptance-artifacts/AWOP-09-19-C19-R9-D/candidate-0.1.40へsymlinkを保全して永続保持し、selected checksumsを照合した。packed Runtime 143 moduleとcandidate compileのbyte一致を確認。0.1.39から変わるRuntime moduleはrequest-intake-conversationだけで、指定Protocol契約の更新も保持する。Workerの型検査、compile、52件成功、公式unsigned verifier成功を再利用する。

既存R10の署名/installation update/launcher rollback/publish helperを0.1.39→0.1.40へ限定変更し、CoordinatorのTS型検査が成功。unsigned DMG生成のhdiutil失敗はWorker実行環境の結果として保持する。DMGはCoordinatorの署名公証後の公式packagerで作成する。Apple送信、Installed更新、ローカル公開は未実行で親R9の未完了Gate。新成果物のApple送信について、サービス・目的・対象・送信内容を利用者へ提示し明示許可を確認中。

## Coordinator後続反映

利用者のApple送信許可後、候補0.1.40の署名・公証・公式DMG生成/検証、ローカル公開、公式Installed更新、通常Source反映、Control Plane再起動と再接続を完了した。詳細は親R9の実反映完了記録を正本とする。準備時の未実施Gateは解消済み。候補、署名済み配布物、旧Appと変更前ファイルは永続保持する。
