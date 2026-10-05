# AWOP-05-10-R76: 最新Branch上で未Commit変更の要否を判断して整理

- 状態：DONE
- Group Branch：coordination/runner-setup-copy-20261002
- 優先度：P1
- 見積もり：1人日
- 対応要件：利用者の「各Repositoryを最新化」「退避ではなく処分するか残すかを判断」依頼
- 依存：AWOP-05-10-R74、AWOP-05-10-R75（DONE）

## 目的

取り込み済み・生成・古い差分を処分し、必要な未公開変更だけを各所有Repositoryの作業ツリーへ残す。全差分をstashした状態では終了しない。

## 子Ticket

- [R76-C](AWOP-05-10-R76-C-control-plane-source-cleanup.md)：Control Planeの差分選別。
- [R76-W](AWOP-05-10-R76-W-web-source-cleanup.md)：Webの差分選別。
- [R76-R](AWOP-05-10-R76-R-runner-source-cleanup.md)：Runnerの差分選別。

## 受け入れ条件

- [x] 244入力ファイルについて残す／処分の判断と理由を記録し、必要な未公開変更が所有RepositoryのGroup作業ツリーに存在する。
- [x] 最新Branchの受入済みCI・認可・安全停止・テスト対象を古いコピーで上書きしない。
- [x] 不要な今回の一時コピーとmaintenance stashを削除する。既存Ticket受入Artifact、署名配布物、他者stashは保持する。
- [x] 通常CheckoutのBranch最新化・履歴・既存Sessionを維持する。Commit、Push、PR、配布、開発DB変更は行わない。
- [x] 復元差分の局所検証と未確認Gateを明示する。Source整理の完了を未公開機能の受入・実環境反映と混同しない。

## 最終整理結果

244入力Pathの判断を完了。必要な41変更file（Control Plane26、Web5、Runner10）を所有RepositoryのGroup作業ツリーへ残し、不要203差分を処分した。残す対象は回答済み質問・返信notice・再接続回収・通信競合retry・更新停止待ち・安全な相対Path句読点境界。取り込み済み180、PR前の旧版10、生成1に加え、古いCI/正規compile設定/fixture/metadata/空白差分を処分。

各Worker Reportを回収・実差分とAC/局所結果を照合して3子Ticketを_accept。Web43、Runner99+30、Control Plane84、合計256局所test pass/0fail/0skip。対象型検査・compile・lint/境界チェック・diff check成功。実DB migration/backfill/競合、実Runner連携、全体CI、実画面・配布は未確認。Source整理の完了であり、未公開変更の機能受入ではない。

必要Sourceの最終checksumと最新ordinary Branch/HEAD/cleanを削除前後に検査し、今回のmaintenance stash4件、244一時Sourceコピー、old patch・全差分JSON・単発checkerを削除。既存受入Artifact、配布物、他者stashは保持。明細とsanitized Evidenceは acceptance-artifacts/local-source-cleanup-r76/final-decisions.json と各Repository handoff、cleanup-result.json。branch-refresh入力Directoryは判断用metadataだけを保持し、Source退避は残さない。

Commit/Push/PR・配布・開発DB変更・Session再起動なし。R63/R67の本整理用一時予約を解除し、既存未完了AC/Evidenceは維持する。次に実装・PRへ進める際は採用差分を保持して、未確認DB/実連携Gateを新Snapshotで検証する。

## 判断済み入力

入力は acceptance-artifacts/branch-refresh-20261006/2026-10-05T15-54-05.754Z/ の snapshots.json と各 files/。差分JSONは「入力が -、現在upstreamが +」の向き。180ファイルはupstreamとbyte一致、10はPR前既知旧Source、1は生成next-env。残る53には未公開の回答済み質問表示、返信保持、通信再試行、パス境界修正と、旧CI・class実装等が混在する。

必要な変更の復元は既存編集の保全であり、新しい製品仕様・Featureを追加しない。不確実な仕様を推測で変更せず、既存要件と差分を照合して個別判断を返す。R63/R67は既存未完了機能の所有を維持し、本整理でDONEにしない。両attemptはCLOSED・Worker IDLE、共有Pathは本整理期間だけR76へ予約し、両Ticketは同時retryしない。
