# test-case-audit2-runner-boundary-composition 実行Summary

- Task: test-case-audit2-runner-boundary-composition
- Worker: slot-2
- Attempt: 8244ce5f-4804-4906-ae5a-33888d096d92
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T16:16:26.964Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f と HEAD の一致を確認し、指定された22宣言を判定した。367行は既存ケースで代替できるため削除可、残る21宣言は維持を推奨する。1010行と1051行は親テストとそのサブテストとしてまとめて報告した。テスト実行とファイル変更は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|103|残す|Worktreeが準備途中で失効、異なるTaskに属する、または不正な例外を返す場合、起動拒否と安全な理由分類が崩れると不正な作業領域の使用や情報露出につながる。近接テストは隔離ポリシー自体の失効を検査するが、準備境界の分類とFinalizerへの失効伝播は代替しない|src/execution/task-execution-gate-preparation.ts:217、tests/unit/awop-05-08-process-isolation.test.ts:154、tests/unit/awop-05-08-runner-boundary-composition.test.ts:237: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|262|残す|Provider Permission envelopeが与えられた場合、decisionまたはsnapshotの識別子やversionが不一致でも許可されると別の対象の許可を流用し得る。現行要件はProject単位の追加許可を要求しないため、その許可の必須性ではなく、残存する任意入力経路の整合性を検査している|src/execution/task-execution-provider-permission-input.ts:245、src/security/provider-permission.ts:286、src/security/provider-permission.ts:313、spec:requirements/05-local-runner.md:161: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|293|残す|任意のProvider Permission decisionが拒否、不一致または余分な値を含む場合、例外に入力内容が混入すると秘密情報が漏れる。固定例外と正常入力の双方を検査する|src/security/provider-permission.ts:418、src/execution/task-execution-provider-permission-input.ts:268、spec:requirements/05-local-runner.md:50: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|314|残す|任意のProvider Permission decisionが対象accountと一致しない場合、公開実行境界が拒否を正規化せず進めると不正なCLI起動や入力値の露出が起こり得る。262行と293行はgate自体の検査で、実行境界の起動抑止は代替しない|src/execution/task-execution-provider-permission-input.ts:245、src/execution/task-execution.ts:688、tests/unit/awop-05-08-runner-boundary-composition.test.ts:262: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|367|削除可|拒否対象はmutableかつstart欠落の入力であり、このテストだけではmutable拒否を独立して証明しない。start欠落の拒否は423行が凍結済み入力で、正常な凍結済みcapabilityの受理は384行が確認するため、観測済みの拒否と受理は代替される|tests/unit/awop-05-08-runner-boundary-composition.test.ts:384、tests/unit/awop-05-08-runner-boundary-composition.test.ts:423、src/execution/task-execution-process.ts:196: 削除可
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|384|残す|OS境界の起動・結果・停止channelが部分的または時間無制限の場合、起動やcleanupが完了せず実行枠やprocessが残り得る。VM Host固有の近接テストとは異なり、共通OS capability検証を対象とする|src/execution/task-execution-process.ts:150、src/execution/task-execution-process.ts:183、tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:149: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|423|残す|隔離をENFORCEDと宣言してもOS所有のstartがないcapabilityを許すと、隔離を実施できないまま実行経路に進むおそれがある。367行は非凍結という別の拒否条件も含み、欠落start単独の代替にならない|src/execution/task-execution-process.ts:141、src/execution/task-execution-process.ts:196、tests/unit/awop-05-08-runner-boundary-composition.test.ts:367: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|441|残す|OS隔離が利用できないTaskを受けた場合、公開実行境界が起動を拒否し安全な結果を返さなければ、隔離なし実行またはcommand・credentialの結果への露出につながる|src/execution/task-execution-gate-preparation.ts:146、tests/unit/awop-05-08-runner-boundary-composition.test.ts:460、spec:requirements/05-local-runner.md:50: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|477|残す|不正なTask IDにローカルPathが含まれる場合、拒否結果にIDを反射するとControl Plane側へPathが漏れ得る。通常のOS境界拒否を調べる441行では不正IDの経路を通らない|src/execution/task-execution-scope-input.ts:72、tests/unit/awop-05-08-runner-boundary-composition.test.ts:491、spec:requirements/05-local-runner.md:50: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|497|残す|Task入力がOwnerの環境変数やegress設定を指定した場合に受理すると、Task側がOwnerの許可境界を上書きし得る。入力拒否とOwner resolver呼び出し前の停止を検査する|tests/unit/awop-05-08-runner-boundary-composition.test.ts:511、src/execution/task-execution-gate-capabilities.ts:166、spec:requirements/05-local-runner.md:157、spec:requirements/05-local-runner.md:161: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|604|残す|受理済みCommandからIngress、resolver、実行境界への接続が壊れると、正しいTask identityに対応する安全な拒否結果が返らない。833行は同じ構成を利用するが、結果のidentityと拒否理由を検査しない|src/execution/runner-task-ingress.ts:429、tests/unit/awop-05-08-runner-boundary-composition.test.ts:655、tests/unit/awop-05-08-runner-boundary-composition.test.ts:833: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|673|残す|Task、Worktree、ProjectまたはRepositoryが一致しないcapabilityからbindingを公開すると、別の対象に実行や後続操作が結び付く。717行のIngress検査はproducer自体のProject・Repository・lifecycle照合を代替しない|src/repository/task-worktree-lifecycle.ts:639、src/repository/task-worktree-lifecycle.ts:661、tests/unit/awop-05-08-runner-boundary-composition.test.ts:717: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|717|残す|resolverが別Task、偽造または失効済みWorktreeを返した場合、Ingressがbinding公開とprocess起動の前に拒否しなければ誤った対象に操作が及ぶ。673行はproducer単体でありIngressの順序は検査しない|src/execution/runner-task-ingress.ts:673、tests/unit/awop-05-08-runner-boundary-composition.test.ts:673、spec:requirements/10-deployment-and-quality.md:100: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|766|残す|binding公開の非同期処理中にSessionまたは復元世代が変わると、公開後の再確認がなければ古いCommandがprocessを開始し得る。872行はresolver中の変更を扱い、公開後の再確認は代替しない|src/execution/runner-task-ingress.ts:686、src/execution/runner-task-ingress.ts:700、tests/unit/awop-05-08-runner-boundary-composition.test.ts:872、spec:requirements/10-deployment-and-quality.md:124: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|833|残す|IngressがIntentの永続化前にTaskを解決、または終端Resultを保存しない場合、障害後に実行状況が不明となり重複処理や誤った復旧につながる。Journal単体の類似検査はIngressとの接続を保証しない|src/execution/runner-task-ingress.ts:429、tests/unit/awop-05-06-intent-result-lifecycle.test.ts:55、spec:requirements/05-local-runner.md:143: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|872|残す|Worktree解決中にSessionまたは復元世代が変わる場合、binding公開を止めUNKNOWNとして再送時のeffectを抑止しなければ、古い操作や重複操作が生じ得る。766行は公開中の変更であり失効位置が異なる|src/execution/runner-task-ingress.ts:667、tests/unit/awop-05-08-runner-boundary-composition.test.ts:766、spec:requirements/05-local-runner.md:143: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|914|残す|binding producerがtransport由来に見える例外を投げた場合、外部依存の例外を本物のSession拒否として扱うと障害の分類と復旧判断を誤る。実際のJournalでUNKNOWNと安全な拒否を確認する|src/execution/runner-task-ingress.ts:426、src/execution/runner-task-ingress.ts:447、tests/unit/awop-05-08-runner-boundary-composition.test.ts:926: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|936|残す|Journalがeffectを実行せず分類済み拒否を返す場合、Ingressがその理由を信頼すると実際には発生していないSession失効を報告し復旧判断を誤る。914行はproducerの例外であり、Journalからの偽の戻り値ではない|src/execution/runner-task-ingress.ts:436、src/execution/runner-task-ingress.ts:456、tests/unit/awop-05-08-runner-boundary-composition.test.ts:914: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|953|残す|Intentの書込みが失敗した場合にresolverや実行を進めると、操作記録なしのeffectが発生し再送時に重複し得る。980行は終端Resultの書込み失敗で、失敗時点が異なる|src/execution/runner-task-ingress.ts:429、src/execution/runner-task-ingress.ts:454、tests/unit/awop-05-08-runner-boundary-composition.test.ts:980、spec:requirements/05-local-runner.md:143: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|980|残す|effect後の終端Result保存が失敗した場合に成功を返すと、永続状態と通知結果が食い違い、再送や復旧で誤判断し得る。953行のIntent書込み失敗とはeffect実行の有無が異なる|src/execution/runner-task-ingress.ts:429、src/execution/runner-task-ingress.ts:454、tests/unit/awop-05-08-runner-boundary-composition.test.ts:953: 残す
- CASE|tests/unit/awop-05-08-runner-boundary-composition.test.ts|1010,1051|残す|cleanup、Lease失効、取消しの停止が競合した場合、最初の停止原因や結果が上書きされたり、停止処理が重複してprocessが残ったりし得る。1010行の親テストは1051行の各シナリオを実行するため、両宣言を維持する|src/execution/task-execution.ts:490、src/execution/task-execution.ts:743、src/execution/task-execution.ts:772、tests/unit/awop-05-08-runner-boundary-composition.test.ts:1123、spec:requirements/05-local-runner.md:98: 残す

## Findings

- 報告（未検証）: 367行のケースはmutable拒否を独立して検証していない。mutable拒否そのものの保証を追加したい場合は、startを含む完全なcapabilityを非凍結にした入力が必要だが、これは今回の削除可否判定とは別の検証提案である。
- 報告（未検証）: Provider Permissionに関する判定は、現行要件がProject単位のProvider／Adapter許可を要求しないことを踏まえ、実装に残る任意のenvelope処理に限定した。
- 報告（未検証）: 判定は指定範囲の静的照合に基づく。隔離環境を準備せず、テスト、実App、既存DB、外部サービスは実行・操作していない。

## Follow-up

- なし
