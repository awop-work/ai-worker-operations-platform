# AWOP-05-10-R72: Web会話で保存済み確認質問を読む

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- 優先度：P1
- 見積もり：2人日
- 対応要件：`requirements/03-request-contract.md` §6.1–6.4（開始したWeb入口で質問へ回答する）
- 依存：AWOP-05-10-R69（DONE）、AWOP-05-10-R68（DONE）

## 目的

Web Request会話の本人限定GETで、実際に保存された未回答ClarifyingQuestionのIDと質問文を取得できるようにする。

## Write Scope

- `src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/persistence/clarifying-question-repository.ts`
- `tests/integration/awop-05-10-r72/`
- `tests/unit/awop-05-10-r72-question-read.test.ts`
- `dist/request-intake-web-question-delivery/`

## 対象

- [x] 既存の会話GETを拡張し、従来の`messages`と別に、保存済み未回答質問を`unresolvedQuestions: [{questionId, question, answerMethod}]`で返す。IDはClarifyingQuestionの永続IDであり、会話メッセージIDやRunner生成IDを流用しない。未回答ゼロ件は空配列。
- [x] 既存のRequest本人・Project・ACTIVE membership・session／restore generation認可を先に通し、質問読取にも同じ本人境界を適用する。GETで質問状態を変更しない。
- [x] 複数質問の順序と回答済み除外を固定し、質問文・回答方法だけを公開する。内部のRepositoryルート、Secret、AI用context、他人の質問を返さない。既存会話の返信文・順序と`ANSWER`投影は保つ。
- [x] Web担当へexact response fixture、型・取得手順・失効時の扱いを引き渡す。公開Protocolや既存POST本文は変更しない。

## 対象外

Web画面、Runner source、承認後のTask作成、公開依存更新、R2 map/read/analysis/persistence、開発DB変更。

## 受け入れ条件

- [x] 実際のRunner CLARIFYING適用後、同一RequesterのWeb会話GETが保存済みquestionIdと質問を返し、そのIDを既存POST `ANSWER`へ渡せる。
- [x] 他Project／他人／退会・失効sessionの読取は存在を漏らさず拒否し、回答後のGETから解決済み質問が消える。複数質問・旧返信も正しく扱う。
- [x] 独立した対象Unitと必要な専用DB・認可検証、型検査・Lint・diff checkを実施し、source／exact fixture／checksumを保持する。

## 開始Gate

R69の永続Question／既存会話GETとR68のDTOが受け入れ済み。R71は別のintegration test／fixture／tsconfigを所有し、このTicketはそれらを変更しない。R2-D0/D1のScopeと非重複。現在のGroup Branch／base／差分を確認してからDispatchする。

## 検証と引継ぎ

実DBはCoordinatorが専用loopback awop_testの一時schemaで実行する。Workerは新suiteと安全な実行入口、匿名化されたfixtureを用意し、DB入力を読まない。既存R69/R71 DB suiteを自分の成功Evidenceとして数えない。R71の新joined display testが使う実GET結果とWebの質問回答に必要な契約を固定する。通常Checkoutへの反映、実AI、外部接続、commit/push、アプリ配布は行わない。

### attempt-01 Coordinator review

GET実装、本人限定Reader、Unit／専用DB suite、fixture・checksumを回収し、manifestの実ファイルを照合した。通常のControl Plane環境にある旧Protocol packageのexport不足で型検査・Unitが実行できず、専用DBも未検証のため受け入れない。受け入れ済みR68 packageを使う隔離consumerで対象sourceの型検査・Unitを実行し、必要なら局所修正する。既存の公開依存pin、通常checkout、R71の成果を変更しない。Coordinatorが専用DB suiteを後続で実行する。これは解消可能な検証条件なのでTicketはIN_PROGRESSを維持する。

### attempt-02 Coordinator acceptance evidence

隔離consumerのR68 package checksum、strict型検査、Unit 9件、exact GET fixture parity、対象Lintを確認。Coordinatorがloopback `awop_test`の専用`r72_`一時schemaでDB 7件を実行し、7成功・失敗0・skip0・cleanup成功。実GETはRunner CLARIFYING保存、既存POST ANSWER、旧返信と複数質問、他Project／他人／退会／失効／旧generation拒否を検証した。最終source・fixture・checksumを`acceptance-artifacts/AWOP-05-10-R72/attempt-02/delivery/`に保持し、Web側の同一fixtureとのbyte parityも確認した。実AI・native BrowserはこのTicketの検証対象外。
