# AWOP-02-10: 作業計画見直しの追加Roleを廃止

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- Group：AWOP-02-10
- Integration target：develop（Runtime）、main（仕様）
- Group Branch：coordination/awop-release-demo-20261001
- 依存：AWOP-02-10-C0、AWOP-02-10-C1、AWOP-02-10-C2

## 目的

TASK_PLANNERの個別付与を廃止し、本人の作業計画の見直しを通常の担当者権限で扱う。要件・仕様の作成Roleと既存の作業範囲承認は保持する。

## 対象

C0：要件本文の改訂。C1：Control PlaneのRole Catalog、認可、Assignment API、永続Roleの前進Migrationと関連Test。C2：Webの追加Role選択と関連API／Test。公開共有ProtocolとRunnerはTASK_PLANNERを直接定義していないことを初期検索で確認。必要な追加変更が見つかれば根拠をReportする。

## 受け入れ条件

- [x] 要件と画面から独立した作業計画見直しRoleがなくなり、REQUEST_CREATORが残る
- [x] TASK_PLANNERなしで現行RequesterのRequest／full-Plan見直しが成立し、他人／別Project／Viewer／退会者への拡大がない
- [x] 既存TASK_PLANNERの永続割当を安全に廃止し、前進Migrationと関連認可のDB検証が成功する
- [x] Contract再承認、状態／Version、通常Workflowの停止・再開制御を維持する
- [x] 全子受入、実差分レビュー、必要なValidation、仕様／API／UIの整合を確認する

## 承認済み変更（2026-10-01）

利用者は「作業計画の見直し」を独立した追加権限で制御する必要がないとして、廃止を承認した。REQUEST_CREATOR（要件・仕様の作成）は残す。本人が担当するTaskの承認済みTask Contractの範囲内の計画見直しは通常の担当者権限に含める。Queue登録前で担当Taskが未成立の場合はRequest本人の見直しを扱う。他人のRequest／Taskをこの変更だけで編集可能にしない。作業範囲変更のRequester再承認、Project境界、ACTIVE Membership、Viewer拒否、Runner本人確認、Version／状態／競合検査は維持する。

既存要件がTASK_PLANNERを持つ別参加者による見直しを記載している点は、このユーザー決定で置き換える。既存の実装と承認済み契約から本人の判定データを確認し、Task Plan全体へ他人のTaskが混在する場合に担当者であることだけで全体変更を許可しない。必要な対象情報が既存Portにない場合は、欠ける型と呼出箇所をReportに具体化し、許可を広げて代替しない。

## 実行制約

Coordinatorが受入を担当する。新規依存取得、外部接続、Commit、Push、PR、Deploy、実利用者DB変更は禁止。既存の無関係な起動修正、R4／R5成果を保持する。実装・Reviewでは共通Workflowの該当Skillとchoose-effective-testsを使う。成功済み全体検証の反復を避け、今回の認可境界を直接確認する最小の検証を選ぶ。正式Ticket、Summary、Runtime割当情報はWorkerが変更しない。

## 子Ticket受入状況（2026-10-01）

C0とC2をReport・実差分・Validationで受入済み。C1はHostの環境注入失敗を回収後、none Profileでattempt-02の実装を継続。専用loopback awop_testの既存接続設定は確認済み。親の認可・DB・API／UI整合Gateは未完了のためIN_PROGRESSを維持。

## 受入範囲の確定（利用者決定、2026-10-01）

利用者は「追加権限の廃止だけを今回完了する」を選択した。今回の受入はTASK_PLANNERの廃止、REQUEST_CREATORの維持、現行RequesterのRequest／full-Plan見直し経路の追加Role不要化、既存Project／Membership／Viewer／Contract再承認／Version検査までとする。担当Taskだけを指定してAIへ見直しを依頼する新しいMutation／通信経路はAWOP-02-11へ分離し、今回の完了Gateに含めない。full-Plan経路で割当済みTaskを扱えない点は安全な拒否として維持し、担当者専用機能の実装完了とは報告しない。

Coordinator検証：固定Protocolの生成物へSourceの実行時参照を補い、Repository既存のImport alias rewriteを実行。新しいawop_test隔離SchemaへMigration 59を含む前進Migrationが成功。C1／C15の実DB Integrationは4成功・0失敗・0Skip。今回のSchema残存0件。失敗した最初のIntegrationは生成物のImport解決エラーであり、成功扱いにはしていない。全DB Reset／開発DB Migrationは実施していない。

Coordinator追加検証：C16 Plan Route実DB Integrationは終了処理を含め3成功・0失敗・0Skip。Migration成功、今回の隔離Schema残存0件を確認。実行準備として既存DB管理Scriptを生成し、製品Sourceは変更していない。C1／C15の4件と合わせて実DB検証7件が成功。開発DB・StagingにはMigrationを適用していない。

## Coordinator親受入（2026-10-01）

C0／C1／C2がDONE。要件5ファイル、Control Plane12 Path、Web4 Pathを確認し、TASK_PLANNER廃止とREQUEST_CREATOR維持が一致。既存Requesterの見直し、Viewer・別Project・別人・失効・Version境界、Contract再承認を保持。Web27件、Control Plane Unit12件、実DB7件、Typecheck／Lint、Migrationと隔離Schema cleanupが成功。対象Worker Worktreeで成果を保持し、通常Web作業ツリーの別変更は上書きしていない。開発DB／StagingへのMigration適用、Commit／Push／PRは未実施。担当Task指定機能はAWOP-02-11（BACKLOG）に分離し、今回の実装完了を主張しない。

Web成果は通常PR #26（develop宛て、Head 3f7e399）へ引渡し。最新develop統合後の関連53件とBuildが成功。Control Plane成果はPR #123で引渡し。

## まとめPR引渡し（2026-10-01）

[Control Plane PR #123](https://github.com/awop-work/awop-control-plane/pull/123)、develop宛て通常PR、Head `1453551`。最新Safety Worker／Project削除との統合後、Typecheck・対象Compile・関連30件・Lint・diff check成功。関連Webは[PR #26](https://github.com/awop-work/awop-web/pull/26)、Head `3f7e399`、Typecheck・関連53件・Build・CI成功。正式TicketとSummaryは[仕様PR #233](https://github.com/awop-work/ai-worker-operations-platform/pull/233)。Merge／Deployは未実施。

## CI修正（2026-10-01）

PR #123の初回通常checkでは、旧Planner Actor／Requester情報の欠けたFixtureによる5失敗を確認。AWOP-02-10-R1で既存Unit 2ファイルを修正し、関連22件、Compile、Lint、diff checkが成功。修正Commit `513946c9` を同PRへ反映。製品コードの認可条件は変更していない。[CI Run 36810939821](https://github.com/awop-work/awop-control-plane/actions/runs/36810939821)の通常checkと必須Critical database gatesが成功。Merge／Deployは未実施。
