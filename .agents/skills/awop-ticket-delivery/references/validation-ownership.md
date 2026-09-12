# Validation Ownership

変更に直接対応する検証はWorker、Repository全体の回帰確認は最終統合Snapshot／PR CIが所有する。このReferenceを共通方針の正本とし、実在するCommand・環境条件は各所有Repositoryの `package.json`、README、CIで確認する。

## Worker

- ACと変更した境界に対応するTest、対象Typecheck／Lint、差分確認を実行する。DB・Migration・Transaction・認可・Concurrencyの必須検証を省略しない。
- Test失敗はScope内で修正して影響する検証を再実行する。retryで関連内容が変わっていない成功済みの重い検証を無条件に繰り返さない。
- 全体Lint／Typecheck／Test／Buildを各子Ticketで機械的に繰り返さない。D3という名前だけで全体確認を追加しない。
- 一般回帰としてTicketに残る全体Commandは、局所確認を実行したうえで統合Gate／PR CIへの委譲をReportへ記録できる。全体Command自体がACであるCI改善・横断Refactor・受入Ticketでは委譲しない。
- Ticket番号を含む専用npm scriptを増やさず、既存Commandまたは対象を指定する直接実行を使う。共通入口を追加する場合は安定した能力／領域名にする。

依存関係のInstallは初回・lockfile変更・環境不足時に行い、毎attemptの儀式にしない。未実行やskipは成功とは区別し、理由と検証できていない境界を記録する。

## 環境を要する検証

通常の局所検証にRelease／Staging専用条件を持ち込まない。署名・notarization・承認済み実機・外部環境は、それ自体がTicketのACまたは該当Gateである場合に要求する。安全なLocal Fixture／Mockの証拠を本番・Releaseの証拠とは扱わない。

実DBのACは実DBで確認する。専用の使い捨てTest DBだけを使い、開発・本番DataをResetしない。利用可能なUnit確認は続けられるが、Mock成功で必須DB Evidenceを代替しない。

## CoordinatorとPR CI

通常の子Ticketは実差分・Scope・AC・局所Validation・Ticket固有の否定系Evidenceを確認して受け入れる。全体回帰の委譲だけではpartial／blockedにしない。

PRへ出す最終Snapshotで全体回帰を確認する。同じHeadのCIが必要範囲を網羅すればそれを正本とし、同じ全体検証を重複実行しない。CIが不足するGate、またはPR前に必要な検証だけをローカルで補う。

CIがgreenでも、ACに対応するIntegration TestがskipならそのGateは未検証である。必須Testの実行対象・環境条件・pass／fail／skipを確認する。

失敗は原因を所有するTicketまたはIntegration Follow-upへ戻す。全Workerへ同じ全体Testを再Dispatchしない。修正・Conflict解消・統合でSnapshotが変わったら影響に応じて再評価し、最終HeadのCI結果を確認する。
