# AWOP-05-10-R26: 自分のRunner登録を削除するServer API

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 依存：AWOP-05-10-R25（DONE）
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md 8.2、利用者の依頼
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的・固定Contract

Native uninstallが案内するServer登録削除を実行できない。自分のRunner登録をProject共通で解除し、認証を失効するAPIを実装する。Contractは DELETE `/api/auth/me/runners/[runnerId]`、成功204（bodyなし）。同じ所有者による削除済みRunnerの再削除も204。未認証401、CSRF拒否403、存在しない／他人所有404、予期しない障害503。失敗bodyは既存error形式を使い、情報漏洩しない。Cookie Sessionと既存CSRF header・Origin検査を使う。Web側R27はこの固定Contractで並行開始できる。

履歴の物理削除は行わず、既存status／失効Contractに合わせてトランザクションでRunner、全Device Credential（更新準備中を含む）、Session、Runner／Repository bindingを無効にする。既存接続も以降の認証・Task取得等を拒否し、新規登録とは別のidentityとする。実行履歴や他人のRunnerを変更せず、削除済みRunnerは自分の一覧と利用候補から消す。接続中Sessionへの処理は現行runtime境界を調べて最小接続とし、成功を装う省略をしない。状態語・履歴保持・既存権限との矛盾はReportする。

## Write Scope

- `src/app/api/auth/me/runners/`
- `src/control-server/runner-transport/runner-registration-removal.ts`
- `src/control-server/runner-transport/runner-authentication.ts`（失効の利用境界が不足する場合のみ）
- `src/control-server/persistence/project-settings-read-repository.ts`（削除済みRunnerの一覧除外に必要な最小変更）
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `tests/unit/runner-registration-removal.test.ts`
- `tests/unit/awop-09-19-c8-personal-runner-contract.test.ts`（一覧除外のクエリ期待値更新のみ）
- `tests/unit/awop-07-12-r6-runner-authentication.test.ts`（新しい行ロックに対応するDB double更新）
- `tsconfig.control-plane-tests.json`（新Testの型検査・compile対象への追加）
- `.github/workflows/ci.yml`（専用Test DBで新Testを実行する接続だけ）
- `tests/integration/runner-registration-removal.test.ts`

Schema／migration、Protocol、他Repository、Git履歴、実ユーザーの登録変更は対象外。Readerの実Pathは開始時調査し、必要な最小修正PathをCoordinatorへ返してScope確認後に実装する。汎用cleanup frameworkは追加しない。

## 受け入れ条件

- [x] Cookie Session・CSRF・所有者認可が実経路で適用され、匿名／他所有者／不正CSRFは副作用なく拒否する
- [x] 自分の対象Runnerだけを原子的に失効し、旧Credential・既存Session・bindingから利用できず、一覧から消える。履歴・他Runnerは保持する
- [x] 二重削除と登録／認証の競合、途中失敗rollbackを専用実Test DBで検証する。Mockだけで必須DB Evidenceを代替しない
- [x] 固定HTTP Contract、対象型検査・関連Test・diff checkが成功し、実ユーザーDataを変更していない

## 開始Gate・検証

R25 DONE。対象ScopeにActive attemptなし。通常Checkoutのコメント機能差分を触らずSession Worktreeを使用する。既存認証・CSRF・Persistence・失効Contractを読んでから実装する。Runtime Rootは割当とattempt結果だけに使い、Ticket／SummaryはWorkerが編集しない。全体回帰は最終統合Snapshot／PR CI。DBはlocal-test-db専用で開発DBをresetしない。型・Next.js境界・choose-effective-testsを適用する。

## attempt-01後の検証分担

Hostにlocal-test-db sourceが渡っておらずCodexは起動していない。Sessionを再起動せずnoneでretryし、Workerは実装・Unit／型検査と専用DB統合Testの実装を進める。DB Gateは省略せず、Coordinatorが既存ローカル秘密設定を出力しないsubprocessへ注入し、loopback `awop_test` と開発DBの分離を確認して実行する。Workerが秘密値を読んだりReportへ出したりする必要はない。実DBの未実行は受入前のGateとして明記する。TicketはIN_PROGRESSを維持する。

## attempt-02の継続

実ReaderのScopeは現在project-settings-read-repository.tsへ訂正済み。失効済みRunnerの一覧除外を実装する。新しい行ロックに合わせ既存認証Test doubleを更新し、新Testを恒久の型検査／CIへ接続する。Scopeを上記へ追加した。既存recordUserOperationキー期待値の失敗は今回差分に由来するか比較し、baselineでも失敗する場合は明確なEvidenceをReportして本Ticketへ無関係な修正を混ぜない。Worker担当完了はcompletedで返し、CoordinatorのDB Gateは未検証として引き渡す。

## attempt-03後の継続

関連一覧Testの期待値修正をScopeへ追加。現在の差分を保持し、失効済みRunnerの一覧除外の期待値だけ更新して影響するUnitを検証する。Worker局所完了はcompletedで返す。実DB GateはCoordinatorが5件実行し、skipでは受け入れない。成功済み全体検証は繰り返さない。

## Coordinator実DB Gateの修正依頼

秘密設定を非表示で展開し、loopback awop_testの実Integrationを実行。5ケースのうち3件成功、2件失敗、after cleanupも失敗（runner countにはafter失敗を含み6件・fail3）。skip0。関連する成功済みUnitを繰り返す必要はないが、次を同じTicketで修正する。

- 同時二重DELETEの片方が503、期待204。Session connectとの競合時にもremoveが拒否される。Prisma raw row-lock queryのSerializable conflictはP2010／meta.code40001（could not serialize access due to concurrent update）で、現在のP2034だけのretryに入っていない。既存DB error分類規約を使い、実際のserialization conflictだけを限定retryし、他のDB障害をretry／成功で隠さない。認可・atomic失効を緩めない。
- fixtureのafterでProject削除前にTest自身が作ったproject_automation_settingsを削除しておらずFK違反。Testの自分のProjectだけを確実に後始末し、他Dataを変更しない。実データと混同しない。

Workerは再現に必要なUnitも最小で追加し、実DB GateはCoordinatorが再実行する。テストコードのassertを弱めて成功にしない。Scopeは既存のremoval implementationとintegration fixture内。現在のraw private logは利用者向けEvidenceではなく、秘密値を含めず上のsanitized診断を根拠にする。

## Coordinator受入記録（2026-10-03）

completed Report、Write Scope、実差分を確認。12Pathの増分を通常Control Planeへ統合し、最終Worker Snapshotと一致。他者のコメント機能差分は保持。Cookie Session・CSRF・所有者認可、全Project共通の原子的失効、履歴保持、一覧除外、既存認証への接続を確認した。

専用loopback awop_testの実DB Integrationはpass5／fail0／skip0、after cleanup成功。匿名・不正CSRF・他所有者の拒否、二重削除、Credential／Session競合、rollback、旧認証拒否、新identity登録、一覧除外を確認。P2034またはP2010かつ40001だけ限定retryし、他のDB障害は隠さない。秘密設定は出力せずDB用途だけ子Processへ注入し、開発DB／実ユーザー登録を変更していない。関連Unit38件と追加retry Unit8件が成功。型検査、compile／Import変換、eslint、diff check成功。bootstrap関連6件は同HEAD baselineでも失敗することをWorkerが確認し、無関係な修正を混ぜていない。一般全体回帰は最終統合Snapshot／PR CI、Web結合受入はR27が担当。Commit／Push／PRなし。
