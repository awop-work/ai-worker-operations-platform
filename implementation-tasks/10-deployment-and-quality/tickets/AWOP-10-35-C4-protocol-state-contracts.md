# AWOP-10-35-C4: 初期解析・会話・CLI Task契約の所有者を分ける

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：利用者指定計画フェーズ2、親AWOP-10-35、`requirements/09-interface-and-artifacts.md` §14.3・15.1、`requirements/05-local-runner.md` のCLI受領・再送、`detailed-design/architecture/system-architecture.md` の共有Contract境界、`requirements/13-decisions.md` のMap Phase 1例外
- 対応AC：該当なし（公開動作を変えない利用者依頼）
- 依存：AWOP-10-36の登録／Finalizer抽出済みSource。C2の追加CI変更とは実装依存なし。同じSourceを変更する別作業とは直列化する

## 目的

Protocol集約ファイルに残る初期解析・会話・CLI Taskの型とcanonical入力検証を、それぞれ一緒に変更する所有者へ配置し、既存の公開入口・Wire・振る舞いを維持する。

## Write Scope

所有Repositoryはprotocol。既存Branch `refactor/protocol-contract-boundaries-20261022` を使う。

- `runner-api/runner-protocol-contract.ts`
- 新規 `runner-api/runner-initial-analysis-contract.ts`
- 新規 `runner-api/runner-conversation-contract.ts`
- 新規 `runner-api/runner-cli-task-contract.ts`
- `runner-api/initial-analysis-transport.ts` のimport先
- `runner-api/task-decision-answer.ts` のimport先
- 必要な公開参照同一性の不足がある場合だけ `tests/boundary-entrypoints.test.ts`

## 対象と配置

- 初期解析のcommand／result／binding・検証・serializer・private helperを初期解析ownerへ移す。
- 会話のcommand／result・approved plan・specification intentと、共通のprivate brand／validator／errorを会話ownerへ移す。既存request-intake／TaskContract／impactの所有者は維持する。
- CLI受領／resume／notificationとCLI Task Readを同じownerへ移す。共有private validatorやbrandを外へ公開しない。
- 既存集約ファイルには小さなRunnerAvailabilitySnapshot型と既存の明示的な互換reexportを残す。登録／Finalizerの受入済みownerは維持する。新ownerは集約ファイルやindexをimportしない。
- 初期解析transportとTask decision answerは、それぞれ新しい直接ownerをimportする。

単なる行数分割・薄い中継・汎用validator・新barrelは作らない。Availabilityは4フィールドの共有投影であり、状態遷移はRunner、認可はControl Plane、Browser投影の入力検証はWebに残す。

| 所有者 | canonical入力・検証の入口 | 保持する相関 |
| --- | --- | --- |
| 初期解析 | parseRunnerInitialAnalysisCommand／Result、ResultForCommand | analysisBindingIdとProject／Repository／Runner／analyst、基準Snapshot、期限、capability、commandとresultの一致 |
| 会話 | parseRunnerConversationCommand／Result、ResultForCommand、配送のForCommand系 | actor／入口、Project／Request／Contract、operation別payload、idempotencyKey、承認・intake・Map参照 |
| CLI Task | parseRunnerCliTaskRequest／Result／Notification、各ForRequest／ForResult、ReadRequest／ReadResult／ReadResultForRequest | 操作・User／Project／Task／Runner／binding／session／client、resume前Execution、read generationと表示状態 |

この表は現在の公開validatorの配置先を示すもので、認可や状態遷移の仕様を新設しない。既存Testでは初期解析のcapability・receipt／duplicate／safe stop・binding replay、会話の操作別payload・認証Commandへのresult相関・stale／再送、CLIのreceipt／resume／通知／readの許容・拒否・query相関を確認する。配置の変更に伴う公開identityとmodule評価順は追加の型・fresh import照合で確認する。

## 対象外

公開名／package exports／Version／Wire／許容入力／正規化／error／freeze／serializerの変更。新機能、認可・永続化・Runtimeの移動、Consumer pin更新、CI・依存変更。既存の初期解析result analysisModeの差やCLI Readのerror変換差を修正しない。Map Phase 1例外を変えない。Commit・Push・PR・Merge・Deploy・外部接続は行わない。

## 受け入れ条件

- [x] 3つの契約群の全定義とprivate helperが対応するownerに一度だけ存在し、2つの内部利用者が直接ownerを参照する。集約ファイルは既存公開入口を保ち、不要な旧定義／importを除去する。循環・Runtime逆依存・不要な薄いmoduleを作らない。
- [x] package root／runner-api／legacyの公開名・値・型・alias／errorの参照同一性とbrandを保持する。正常／拒否／stale／再送、null／省略、binding、検証順序・catch範囲、errorの種類・field、freeze・共有参照、JSON順序の挙動を保持する。
- [x] 現在の未Commit Sourceを基点に移動本体と公開名を照合し、最終候補のstrict Build・全Protocol Test・fresh import・公開型互換・Package確認・diff checkが成功する。全12入口と新ownerのJS／宣言が配布され、入口を解決できる。
- [x] 所有者・canonical入力／validatorの対応、保持した差異、不要コード確認を記録する。Coordinatorによる独立レビューと、使い捨てコピーでのControl Plane／Runner／Webの型互換確認が揃う。実ConsumerのSource・依存pin・node_modulesは変更しない。

## 検証と分担

実装担当は現在の作業Sourceを変更前Snapshotとして保存し、移動本体の同一性・完全な公開名集合・依存方向を比較する。HEADだけを基点にして受入済みの登録／Finalizer抽出を失わない。

既存Testが正常・不正・replay等を十分検出する場合は、同じ振る舞いのTestを複製しない。必要な一時TypeScriptの前後比較では値・直列化・error属性・freeze・共有参照を対象とする。aliasやerror identityは各Package内の入口間で確認し、別々のBuild同士のfunction／unique symbol参照を同一と主張しない。

最終候補でnpm testを1回実行し、strict／noEmitOnError Buildを型検査の正本とする。同一入力の追加noEmitは不要。全12入口と2内部依存をfresh processで読み、配布manifestと新JS／宣言の参照を確認する。TypeScriptの一時Fixtureで既存入口間の型・brand・alias signature互換を確認する。Tool／Fixtureは型検査し、新依存は追加しない。

実装担当の完了報告後、Coordinatorが実差分・検証を確認し、独立レビューと3 Consumer型検査を実施してから正式受入する。担当者はこの後段を未確認と記録し、自己判断で実行済みとしない。Local Worker作業が成功した場合はその完了を報告できるが、正式受入は上記4条件すべての確認後とする。

この変更はpure Contract配置でDB／HTTP／Git／OS副作用を変更しないため、新たな実DB・Browser E2E・署名Releaseは局所受入の前提にしない。Consumer runtime全体とHosted最終回帰は親の横断確認へ残す。局所成功を親全体の完了へ読み替えない。

## 設計根拠

[所有者の調査](../../summaries/2026-10/23/20261023T025125Z-protocol-remaining-contract-ownership-20261023-slot-2-attempt-01.md)をCoordinatorが受入済み。availabilityは小さな投影のため保持し、CLI receiptとreadはprivate helperを共有するため一緒に配置する。Source6ファイルを一つの責務整理として扱い、各ファイル別のTicketやPRへ分割しない。

## 完了記録

2026-10-23、4条件のJev評価をすべて通過後、Coordinatorが実差分・直接の実行記録・独立レビュー・3 Consumerの結果を確認して正式受入。190/190 Test、106前後比較、36負のbrand型検査、17fresh import順序、76配布ファイルと12公開入口、3 Consumer診断0。公開動作を変更せず、Commit・Pushなし。
