# AWOP-09-19-C19-R2: 初回リリースのRepository別構成画面

- 状態：DONE
- 優先度：P1
- 見積もり：6人日（API 3、Web 2、統合確認 1）
- 対応要件：`requirements/08-maps.md` §13.7–13.9、利用者の初回リリース範囲の指定
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C19-R1（DONE）
- Group Branch：coordination/runner-setup-copy-20261002

## 目的

表示Repositoryの切り替え、単一Repositoryの初期解析、解析結果確認・確定を一貫した対象で利用できるようにする。

## 対象

- [x] D0：Repository別の閲覧API・開始判定・Draft取得と登録時commit保存の検証
- [x] D1：Repository選択を構成表示に移し、選択したMap・状態・Draft・承認操作を表示
- [x] 統合：専用DB・認可・複数Repository保存、Web再取得・画面再訪、通常ローカルSourceへの差分反映

## 対象外

全体表示、一括解析、Repository間の関係付け、画面を開いたままの自動更新、新たなグラフ描画Library、AI解析方式の追加、Runnerの配布・公証、実GitHub／AI呼出し、開発DBの書換え・再連携、Commit／Push。未取得commitの旧Dataを無断補填しない。

## 受け入れ条件

- [x] 閲覧可能な利用者が有効Repositoryを選択し、選択したRepositoryのMap・解析状態・Draftのみを確認できる。未解析Repositoryも選択できる。
- [x] 管理者のみが選択Repositoryの解析開始・Baseline確定を行い、既存の委任・Draft編集権限を維持する。
- [x] Aを確定しても未解析Bを開始でき、Bの結果確定後もAのMapを保持する。同一Repositoryの重複開始・古いVersion・他Project・解除済み対象を安全に扱う。
- [x] 選択変更時の遅延応答、旧Dialog、旧Draftを新対象へ適用しない。手動再取得で選択を維持し、画面再訪で最新保存内容を取得する。
- [x] 画面離脱とRunner処理の独立を検証できた範囲と実環境未確認を区別する。
- [x] 新規連携の基準Branch・currentCommitSha保存を実行経路と専用DBで確認する。不具合があれば修正し、旧登録Dataとの区別を記録する。

## 子Ticket

- [D0 API](./AWOP-09-19-C19-R2-D0-repository-map-api.md)
- [D1 Web](./AWOP-09-19-C19-R2-D1-repository-map-view.md)

## 検証

関連Unit／Web interaction、専用loopback awop_testでの認可・登録commit・A確定後B開始と保存、対象型検査・Lint・diff check。外部APIはsynthetic fixtureとし実接続と区別する。既存のR69／R70の変更を保存し、通常Checkoutへの反映は本Groupの増分だけに限定する。

受入Evidence：`acceptance-artifacts/repository-maps/registration-check.json`、`api-validation.json`、`web-validation.json`、`web-browser-observation.json`、`integration-review.json`。認証後の実ブラウザ操作と実Runner解析は未確認。既存登録のcommit欠損は自動補填していない。
