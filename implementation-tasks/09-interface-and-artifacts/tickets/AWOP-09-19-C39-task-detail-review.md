# AWOP-09-19-C39: Task詳細の進行情報と判断導線

- 状態：DONE
- 優先度：P1
- 見積もり：9人日（子Ticketに分割）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C38、AWOP-09-19-C32-D1
- 所有Repository：`awop-web`

## 実装分担

- [C39-D0](AWOP-09-19-C39-D0-task-detail-progress-links.md)：着手可否・関連Task・成果と戻り導線
- [C39-D1](AWOP-09-19-C39-D1-task-decision-modals.md)：統合確認と構成変更判断の進行情報・Modal
- [C39-D2](AWOP-09-19-C39-D2-task-pr-projection-control.md)：作成済みPRのTask読取契約
- [C39-D3](AWOP-09-19-C39-D3-task-pr-link-web.md)：Task詳細のPR導線
- [C39-D4](AWOP-09-19-C39-D4-finalizer-pr-url-protocol.md)：Finalizer結果のPR URL契約
- [C39-D5](AWOP-09-19-C39-D5-finalizer-pr-url-runner.md)：Runnerの実PR URL取得・配送
- [C39-D6](AWOP-09-19-C39-D6-finalizer-pr-url-control-transport.md)：Control PlaneのFinalizer v2配送

## 目的

Task詳細は着手可否と解除条件を中心にし、関連Task、作成済みPR、必要な人の判断へ自然に進める。

## 受け入れ条件

- [x] 進行情報で着手可否、競合・待機の理由と解除条件、受領・再開・中止の可否が分かり、内部工程とQueue数値順位を表示しない
- [x] 関連Taskと作成済みPRへ実在する根拠に基づくリンクがあり、Task一覧へ戻れる
- [x] 統合確認と構成変更判断は必要な時だけ進行情報から開け、判断対象・理由・影響を確認できる
- [x] C32-D1の一つの手動検証・PR作成操作を維持し、個別の内部段階ボタンを戻さない
- [x] 390px／768px／1440pxとKeyboard／Focusで確認でき、Project境界を守る

## 検証

- [x] 子Ticketの実差分・AC・局所検証と統合Chrome確認

## Coordinator Acceptance

C39-D0とC39-D1はともにDONE。Webの受入済み差分で、進行情報から両判断Modalへ開き、実在する対象と根拠、構成と影響への導線、候補・根拠の選択解除、閉じる際のFocus復帰をChromeで確認した。390px／768px／1440pxでは横方向にはみ出さず、Task一覧への戻りと関連Task遷移も確認した。C32-D1の単一Finalizer操作は維持されている。

## 再照合

Task詳細の`ArtifactSummary`は記録ID等を表示するが、Draft PRのURLは表示しない。`TaskView`にもFinalizerで作成したPRの番号・URLがない。C39の「作成済みPRへ実在する根拠に基づくリンク」は未達と判定し、親をIN_PROGRESSに戻した。D2でServer側のTaskとPRの対応を投影し、D3でURLが確認済みの場合にのみ画面へリンクする。C39-D0／D1の受入は維持する。

D2 attempt-03の調査でFinalizerの永続結果にはPR番号だけがあり、URLがないと判明した。D4 Protocolの後にD5 RunnerとD6 Control Plane配送を受け入れ、D2 Task投影→D3 Webリンクの順に、実際に確認したURLをTask詳細へ通す。URLをRepository識別子から生成しない。

## 最終受入

D0〜D6はすべてDONE。D4／D5／D6で実PR URLの契約・取得・配送を接続し、D2でProject／Task境界と番号・URLの整合を確認した永続結果だけをTask読取へ投影した。D3で確認済みPRへのリンクをTask成果へ表示し、PRなし・不正URL・別Projectの否定系をTestで確認した。Coordinatorは隔離ChromeでPRあり／なしTask詳細を390px／768px／1440px、Keyboard／Focusで確認し、D0／D1で受入済みの着手可否・関連Task・判断Modal・一覧への戻りも維持されている。全Preview smokeのRequest画面での停止はAWOP-09-19親の統合確認で扱う。
