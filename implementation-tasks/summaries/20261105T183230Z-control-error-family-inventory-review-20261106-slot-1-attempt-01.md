# control-error-family-inventory-review-20261106 実行Summary

- Task: control-error-family-inventory-review-20261106
- Worker: slot-1
- Attempt: 358f3e8b-ba6e-476e-8127-2294687229ff
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T18:32:30.017Z

## 実行結果

読み取り専用で調査した。defineErrorFamily の直接呼び出しは src/control-server 内に96件あり、Map Draft の変換とトランザクション境界を次の調査候補として特定した。全生成元の本番消費先と共有トランザクション境界の対応付けは未完了のため、網羅的なインベントリとは判断できない。

## 変更Path

- なし

## 検証

- rg -n 'defineErrorFamily|WeakSet' src/shared src/control-server src/app tests: 直接生成元、WeakSet、関連テストを検索した。
- rg -n 'defineErrorFamily[<(]' src/control-server | wc -l: 直接呼び出しは96件。テストは含まない。
- find src/shared src/control-server src/app tests -name AGENTS.md -o -name AGENTS.override.md -o -name CLAUDE.md: 指定された対象ディレクトリ内に追加の該当ファイルは見つからなかった。

## Findings

- 報告（未検証）: 観察: src/shared/error-family.ts:2 は native Error を生成関数から受け取り、name を設定して WeakSet に登録する。判定は code や構造ではなく発行済みオブジェクトの同一性に依存する。新しい Error への包み直しや構造判定への変更は、既存の分類結果を変え得る。通常の Error・TypeError は許容され、defineErrorFamily の使用自体を不具合とは判断しない。
- 報告（未検証）: 観察: 直接生成元のファイル数は persistence 34、workflow 26、task-assignment 18、request 5、conflict 3、runner-transport 2、authorization・analysis・gate が各1。複数 family を持つファイルがあるため、ファイル数と96呼び出しは一致しない。この集計は所在の目録であり、消費先やトランザクション単位での分類を完了したことを意味しない。
- 報告（未検証）: 観察: Map Draft では src/control-server/analysis/change-set-draft-ingress-contract.ts:103、src/control-server/persistence/map-constraints/contracts.ts:86、src/control-server/persistence/map-change-set-draft.ts:76 の family が接続する。src/control-server/analysis/change-set-draft-ingress-policy.ts:163 と :228 は constraint／repository エラーを ingress の限定されたコードに変換し、それ以外の保存失敗を store unavailable にする。ingress エラーは source body、path 値、credential を含めない設計であり、変換時に元エラーや入力値を露出しないことが必要。
- 報告（未検証）: 観察: Map Draft の create は src/control-server/persistence/map-change-set-draft.ts:771 で Serializable transaction を使い、同ファイル:775 で既知 family を再送出し、P2002 と P2034 を別々に分類する。例外を transaction 内で結果値に変える変更は rollback を妨げ得る。Map apply は別境界で、src/control-server/persistence/map-change-set-apply-repository.ts:447 で generation fence を通過させ、:1614 で Serializable transaction を使うため、Draft と一括変更する根拠はない。
- 報告（未検証）: 観察: Queue／claim／cancel 系は src/control-server/task-assignment/queue/queue-repository-contract.ts:38、:78、src/control-server/task-assignment/cancel-state-machine.ts:66、src/control-server/task-assignment/cancel-terminal-transaction-contract.ts:54 などに分布する。queue-repository.ts:1470 は複数 family と generation fence を識別する。これらは接続候補だが、個々の共有 transaction と全 consumer は未確認であり、同一クラスタと断定できない。
- 報告（未検証）: 観察: Runner／Finalizer 系では src/control-server/runner-transport/task-transport.ts:321 が task transport error を REJECTED に分類し、:2958 で診断を伴う再分類を行う。src/app/api/runner/v1/finalizer/route.ts:300 と src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:246 は複数 family を HTTP 応答に分類する。これらを変更する場合、診断の秘匿と既存 HTTP 分類の維持が必要だが、各 status の完全な対応表は未確認。
- 報告（未検証）: 観察: generation fence は src/control-server/persistence/generation-fence.ts:18、:40 の2 family で、Map apply、Queue、conflict 等の複数境界で扱われる。横断的に使われるため、小さな単独置換として扱うには影響範囲が広い。
- 報告（未検証）: 観察: WeakSet はすべて error family ではない。src/control-server/authorization/project-scope.ts:112 の principal token、src/control-server/backup/backup-capture.ts:125 の trusted ports、src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:110 の accepted results は能力・受理済み値の識別に使われる。一方、src/control-server/runner-transport/runner-authentication.ts:38 などには defineErrorFamily を使わない発行済みエラーの WeakSet もあり、両者を一括置換の対象にできない。
- 報告（未検証）: 提案: 次の小さな調査・変更候補は Change Set Draft ingress とその persistence error mapping。直接接続する入力側は src/control-server/analysis/change-set-draft-payload-input.ts と change-set-draft-message-input.ts、変換側は change-set-draft-ingress-policy.ts、保存側は map-change-set-draft.ts、共有 constraint は map-constraints/contracts.ts。既存テスト候補は tests/unit/awop-08-03-change-set-draft.test.ts、tests/unit/awop-08-03-analyzer-server-validation.test.ts、tests/unit/awop-08-01-map-constraints.test.ts。既存の issuance identity、コード、メッセージ、field、機密値の非露出、transaction 外での分類を維持する方針を推奨する。
- 報告（未検証）: 未解決: Map Draft ingress の production composition から HTTP または Runner 応答までの経路、実 DB rollback・競合テストの対象と必須環境、残る直接生成元ごとの消費先と transaction 境界は確認できていない。requirements/08-maps.md:146 は途中の失敗・競合時に後続操作を進めず監査を保持することを要求し、requirements/04-workflow.md:251 と requirements/08-maps.md:227 は DB 保存エラーの503分類修正を今回の対象外としている。これらを根拠に未調査の挙動変更を推定しない。

## Follow-up

- 残る直接生成元を family ごとに消費先まで追跡し、transaction、HTTP 分類、redaction の実際の共有単位で目録を完成させる。
- Map Draft 候補について production wiring と実 DB の rollback・競合テストを確認してから、振る舞いを変えない具体的な変更範囲を決定する。
