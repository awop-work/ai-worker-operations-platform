# control-error-remaining-review-20261102 実行Summary

- Task: control-error-remaining-review-20261102
- Worker: slot-2
- Attempt: 7ed4f876-6ae0-4bfe-818e-344d9d105b49
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T14:44:24.553Z

## 実行結果

残存エラー処理には、発行元を識別するガード、汎用 code 読み取り、message による HTTP 応答決定が混在している。認可、競合、rollback、stale 判定に関わる複数の経路を確認したが、全ファミリーと本番呼び出し元の網羅的な調査は未完了。

## 変更Path

- なし

## 検証

- rg による src、tests および指定 requirements の読み取り: defineErrorFamily を含む src のファイルは125件。Error の code 設定などを含むファイルも多数確認した。テスト、DB、アプリケーションは起動していない。

## Findings

- 報告（未検証）: 【確認した事実】src/shared/error-family.ts は WeakSet で発行済みオブジェクトを識別する。同一 code を持つ別オブジェクトや別モジュールインスタンスで発行されたエラーは、そのインスタンスの is 判定を通らない。一方、汎用 code 読み取りはこの識別に依存しないため、両方を移行対象として追跡する必要がある。
- 報告（未検証）: 【具体的な変更候補：Runner repository setup】src/control-server/runner-transport/runner-repository-setup.ts:100 は Serializable transaction 内で membership と repository の fence、現時点の認可、binding を確認し、競合時は TASK_READ_CONTEXT に限って再認証・再認可しながら最大2回再試行する。同ファイル:115 は binding の認可拒否・version conflict を Error message に変換し、src/app/api/runner/v1/repository-bindings/route-implementation.ts:28 は message から 403／404／409、その他を503に振り分ける。型付き code を共有する変更単位として両ファイルを扱い、message matching を増やさず、transaction 内の throw と再試行条件を維持することを推奨する。既存の message 判定は確認した事実であり、この調査だけで実際の誤応答発生は確認していない。
- 報告（未検証）: 【モジュール境界】同 route:29 は別モジュールインスタンスの可能性を明記し、RunnerAuthenticationError の name と code を読み401を返す。src/app/api/runner/v1/finalizer/route.ts:275 も認証失敗 code を汎用的に読み401を返す。WeakSet guard への単純な置換は別インスタンスからの認証失敗を503へ変える可能性がある。production composition と実際の route 読み込み境界を検証してから判定方式を決める必要がある。
- 報告（未検証）: 【競合・rollback】src/control-server/persistence/baseline-draft-repository-transaction.ts:269 は発行元ガードに続いて汎用 code を読み、P2002 を状態競合、P2034 を version 競合に変換して throw する。src/control-server/authorization/role-permission-mutation.ts:315、:575、:727 は汎用 P2034 判定と membership error の認可拒否・最後の管理者保護・version conflict の判定を持つ。変更時は例外を transaction の中で成功値に変換せず rollback を維持し、競合と認可拒否を区別する必要がある。
- 報告（未検証）: 【汎用 code 読み取り】src/control-server/persistence/task-impact-workflow-prisma.ts:58 の prismaCode は typed guard を使わず、src/control-server/persistence/task-impact-workflow-repository.ts:112、:117、:260、:358 の P2002／P2034 判定に使われる。同様の読み取りは human-gate、map-change、command-outbox、repository-ownership にも存在する。カスタムエラーのガード検索だけではこれらの production decision を捕捉できない。
- 報告（未検証）: 【claim と認可】src/control-server/task-assignment/web-self-task-receipt.ts:45 は現在の membership と TASK_RECEIVE 権限を確認し、:60 以降で transaction conflict、admission reason、version conflict、persistence failure を区別する。src/control-server/task-assignment/cli-task-receipt-production.ts:515 は同じ claim 系エラーを stale、queue full、再開不可などの Runner 応答に変換する。共通の claim error を変更する場合は Web と CLI の両利用側を一緒に検証する必要がある。
- 報告（未検証）: 【stale result と route】src/control-server/runner-transport/remote-cancel-transport.ts:220 は stale な handoff を scope denied の PAUSED に変換する。src/app/api/runner/v1/remote-cancel/results/route.ts:35 は認証失敗401、transport または repository の stale result 409、その他503を返す。結果受理と claim の両経路で stale を成功や汎用再試行へ変えないことが必要。
- 報告（未検証）: 【route と repository の変換例】src/control-server/task-comments/task-comment-web-operation.ts:48 は repository の入力不正、scope 違反、対象不在、保存障害を operation error に変換し、src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:232 は scope 違反と対象不在を同じ not-found 応答にする。両層のガードを個別に変更すると既存の情報隠蔽や unavailable 応答が変化し得る。
- 報告（未検証）: 【その他の発行方法】Object.assign や defineErrorFamily 以外にも、src/control-server/project-access/project-access-mutation-contract.ts:250、src/control-server/request/request-plan-control.ts:129、src/control-server/runner-transport/request-conversation-transport.ts:65、src/control-server/persistence/specification-intent-review-repository.ts:60 の Object.defineProperty、src/control-server/runner-transport/task-decision-answer.ts:39 の直接代入がある。src/control-server/persistence/repository-ownership/github-branch-verification.ts:19 は独立した Object.assign factory を持つ。これらは候補の確認であり、全呼び出し元の調査は完了していない。
- 報告（未検証）: 【要件根拠】requirements/02-project-access.md:89、:115、:119 は現在の membership・本人性・状態と version の確認、client の Project ID だけに依存しない認可、離脱時の権限失効を要求する。requirements/04-workflow.md:176 は Finalizer 開始前の Assignee、状態、Runner／Repository Binding と検証 Snapshot の確認を要求する。エラー表現の変更でもこれらの判定位置と結果を保持する必要がある。
- 報告（未検証）: 【必要な検証】各変更単位について、実発行 error と同形の未発行 error、別モジュールインスタンス、未知 error の応答を確認する。Runner setup は401／403／404／409／503、認可失効と再試行時の再確認を、claim と remote cancel は stale・競合・拒否の結果を検証する。DB integration では transaction 途中の失敗による mutation と audit の rollback、同時更新、generation／binding の stale 拒否を専用 Test DB で確認する。既存候補には tests/unit/runner-repository-setup.test.ts、tests/integration/awop-06-02-claim-reservation-transaction.test.ts、tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts、tests/integration/baseline-analysis-api/production-composition.integration.test.ts があるが、その個々の coverage は未確認。
- 報告（未検証）: 【制限】全125ファイルの発行元と全 production caller、同等 factory、protocol、関連テストを個別に照合していない。したがって上記は確認できたまとまりと変更候補であり、残存箇所の完全な一覧や不具合が他にないという結論ではない。

## Follow-up

- 残る発行元を production caller 単位で棚卸しし、特に request／contract、human gate／map、command outbox／result、finalizer／snapshot、backup／generation の code 読み取りと transaction 境界を確認する。
- 各変更候補の着手前に、関連テストの実際の coverage と production composition におけるモジュール境界を確認する。
