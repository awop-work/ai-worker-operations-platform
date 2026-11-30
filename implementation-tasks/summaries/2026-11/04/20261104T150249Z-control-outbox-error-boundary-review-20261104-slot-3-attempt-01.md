# control-outbox-error-boundary-review-20261104 実行Summary

- Task: control-outbox-error-boundary-review-20261104
- Worker: slot-3
- Attempt: 34405edd-b0e9-4e5b-8471-4dd5904cb7a8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T15:02:49.715Z

## 実行結果

指定範囲内の主要な生成元、消費元、トランザクション境界を追跡し、接続された移行方針を整理した。全コードの書き込み有無と範囲外の本番消費元は確認できていないため、完全な移行計画としては未確定。

## 変更Path

- なし

## 検証

- 指定されたソース、requirements、tests/integration の読み取りと rg 検索: 実施。契約に従い、テスト、DB、ネットワーク、実装は実行していない。

## Findings

- 報告（未検証）: 観測: command-outbox-repository-contract.ts、command-replay-contract.ts、command-result-repository-contract.ts の3系統は Error に code を付与し、WeakSet の発行元 identity で判定する。さらに command-replay-repository.ts:55 にも同様の CommandReplayRepositoryError factory があり、接続された移行で取り残せない。
- 報告（未検証）: 観測: Outbox の INPUT_INVALID、PROJECT_SCOPE_VIOLATION、IDENTITY_CONFLICT はそれぞれ入力不正、Project 境界拒否、同一 Command／Operation の不一致を表す。STORE_UNAVAILABLE と INVARIANT_VIOLATION はストア障害または永続データの不整合を表す。生成箇所は command-outbox-repository-input.ts:93、command-outbox-repository.ts:124。persist の既存 identity 不一致は create 前だが、作成後の行正規化失敗は書き込み後に発生し得るためロールバックが必要。
- 報告（未検証）: 観測: Claim では claim-reservation-transaction.ts:576 に Claim、Lease、Reservation、Execution の作成があり、同:646 で Outbox を追加する。Outbox identity conflict は同:718 で RESERVATION_CONFLICT、claim-reservation-waiting-resume.ts:747,829 では REPLAY_CONFLICT に変換される。いずれも先行書き込みがあり得る。caller-owned transaction の savepoint は claim-reservation-transaction-runtime.ts:116 にある。
- 報告（未検証）: 観測: Replay の入力不正・scope 違反・不正な永続 Result は command-replay-input.ts:211,218,357 から発生する。command-result-repository-support.ts:255 は operation 不明、operation／payload／execution／session／restore generation の不一致を区別する。command-result-applicability.ts:237 は context mismatch、operation unknown、payload mismatch、execution／session／generation mismatch、stale、state-version mismatch、duplicate、out-of-order を判定し、同:447 が拒否を Replay Error に変える。これらの Result create 時の判定は通常 create 前である。
- 報告（未検証）: 観測: command-replay-repository.ts:283 は operation／payload／identity conflict、同:307 は replay 不可、execution／session／restore generation 不一致を返す。replay の identity conflict は同:535 で Audit をトランザクション内に追加し、コミット後に失敗を通知する。単純な失敗時ロールバックへの統一は監査を失う。read の identity conflict は同じ監査書き込みを伴わない。
- 報告（未検証）: 観測: command-result-repository.ts:280 は Command と現在の認可を確認し、拒否時は Audit を書き、トランザクションが正常終了した後に AUTHORIZATION_DENIED を発生させる。同:335 の applicability 拒否、同:360,374 の IDENTITY_CONFLICT、同:388 の OUT_OF_ORDER は Result create 前。同:394 の create と同:402 の acknowledge は同一トランザクションであり、create 後の正規化・acknowledge 失敗はロールバックが必要。完全一致の重複は acknowledge 後に DUPLICATE、競合する一意制約はトランザクション外で再読込して一致なら DUPLICATE とする。
- 報告（未検証）: 観測: Result の INPUT_INVALID、PROJECT_SCOPE_VIOLATION、OPERATION_UNKNOWN、IDENTITY_CONFLICT、AUTHORIZATION_DENIED、AUTHORIZATION_AUDIT_APPEND_FAILED、STORE_UNAVAILABLE、INVARIANT_VIOLATION の生成と変換は command-result-repository-support.ts:77,128 および command-result-repository.ts:144,171,286,360,411 にある。Audit append 失敗は監査トランザクションを失敗させる。STORE／INVARIANT は create または先行する外側トランザクションの書き込み後にも発生し得る。
- 報告（未検証）: 観測: validation-result-acceptance.ts:660 は execution／session／generation／context／state-version mismatch を stale、operation／payload mismatch を command mismatch、Result の scope／unknown／authorization／identity をそれぞれ scope／not found／stale／duplicate に変換し、残りを persistence failure にする。finalizer-commit-result-reconcile.ts:813 と finalizer-push-pr-result-reconcile.ts:857 は Result identity conflict と Replay out-of-order を専用の失敗に変換し、他を persistence failure にする。これらの既存の外向き結果を維持する必要がある。
- 報告（未検証）: 提案: 入力・scope・identity・stale・順序・認可など、判定可能な通常の拒否は、所有する関数から識別可能な直和型の値として返す。Audit を残す拒否は現在どおり Audit をコミットした後に返す。Claim や Result create の書き込み後に失敗する経路では、呼び出し元が失敗値をそのまま transaction callback から返してコミットしないよう、既存の transaction／savepoint 境界でロールバックを保証する設計が必要。想定外の例外は成功や業務上の conflict に変換せず境界まで伝播させる。ただし現在の withStore／mapStorageError は未知例外を STORE_UNAVAILABLE に正規化しており、公開境界での既存動作との整合は移行時に別途確認する。
- 報告（未検証）: 提案: まず command-replay-input.ts、command-result-applicability.ts、command-result-normalization.ts の同期検証と判定を値へ移し、次に Outbox／Replay／Result repository と transaction-bound adapter、続いて Claim／resume と Validation／Finalizer の消費元を同一の接続された変更として移す。最後に3 factory・guard と同様の ReplayRepository factory・guard を除去する。Prisma の P2002 を任意オブジェクトの code だけで信用する既存判定も、信頼できる DB adapter 境界で識別する必要がある。型変更だけ先行させ、書き込み済みの transaction callback が失敗値を正常返却する中間状態は避ける。
- 報告（未検証）: 既存 fake: tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts:188,210 は両 Error factory を投げる fake を使い、同:244,260,291,308 で同一結果の再利用、異なる sequence、競合配送、順序拒否を検証する。値ベースの fake に更新し、未知例外が identity／順序 conflict と誤認されないケースを追加する。
- 報告（未検証）: 既存の実 DB シナリオ: tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts:188 は Claim と pending Outbox の原子性、awop-09-02-C0-durable-command-outbox.test.ts:226 は再起動後の読取り、awop-06-02-claim-reservation-transaction.test.ts:409,434 は caller-owned の遅い失敗と version conflict のロールバック、awop-06-08-resume-priority-execution.test.ts:789,832,974 は resume／restore のロールバックを検証する。awop-09-02-C1-result-replay-stale-guard.test.ts:523,739,910 は replay、拒否 Audit、stale／duplicate／順序、権限失効、Claim generation を扱う。最終検証では専用 Test DB でこれらを実行し、skip を成功と扱わない。
- 報告（未検証）: 必要な追加実 DB 検証: Outbox identity conflict が Claim／resume の先行書き込み後に起きても全行が戻ること、Result create 後の acknowledge 失敗で Result と Outbox が共に戻ること、認可拒否・Replay identity conflict の Audit が残り業務書き込みが残らないこと、同一 Result の競合配送と異なる identity の競合、順序・旧 generation・権限失効を観測すること。各シナリオの既存テストへの包含は全て確認できていない。
- 報告（未検証）: 要件根拠: requirements/05-local-runner.md:90 は Queue／Claim／Lease／Reservation の部分状態を禁止し、requirements/07-conflict-and-gates.md:178,186 は受領時の再確認と原子性を要求する。requirements/10-deployment-and-quality.md:126,134 は復元前の状態失効と Restore Generation 更新を要求する。

## Follow-up

- 未解決: 指定範囲外の production composition、API／Runner 消費元、tests/unit は調査できない。公開 port と factory の全利用箇所、既存 fake、および外部境界での例外正規化を、それぞれの所有者が確認する必要がある。
- 未解決: 各 code の全生成経路について、特に transaction-bound 呼出しと Audit の外側トランザクションを含む書き込み有無を網羅できていない。ReplayRepositoryError を含む全類似 factory の移行範囲も、範囲外の利用元確認後に確定する。
