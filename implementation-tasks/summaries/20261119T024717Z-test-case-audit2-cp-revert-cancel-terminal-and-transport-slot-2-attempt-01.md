# test-case-audit2-cp-revert-cancel-terminal-and-transport 実行Summary

- Task: test-case-audit2-cp-revert-cancel-terminal-and-transport
- Worker: slot-2
- Attempt: 81b3c69e-f597-4ded-a6a6-6616c5dd4aeb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:47:17.567Z

## 実行結果

固定コミットの指定37宣言を個別に判定した。現行の取消・Runner認証経路に必要なケースは維持を提案する。Revert Requestの9宣言は、対象ヘルパーから現行製品経路への接続を確認できず、削除可否を未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: HEADは指定のe093d39b45979b5e05303a6bb7f6600b8e4b0c6fと一致。調査は読み取りのみ。
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|41|残す|Remote確認待ちでも不正な監査理由を先に拒否しないと、不正入力を待機として受理する。|src/control-server/task-assignment/cancel-terminal-transaction-input.ts:443: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|70|残す|取消中以外や古いTask versionで終端処理すると、状態競合または重複更新が起こる。|src/control-server/task-assignment/cancel-state-machine.ts:1695、src/control-server/task-assignment/cancel-terminal-transaction.ts:132: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|105|残す|終端再送時に別Evidence digestを同一操作と誤認すると、不一致を隠して成功扱いにする。|src/control-server/persistence/cancel-terminal-application-repository.ts:582、src/control-server/task-assignment/cancel-terminal-transaction.ts:97: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|136|残す|直列化競合後の再試行が失われると一時的なDB競合で取消が進まない。待機結果を返す経路を検証する。|src/control-server/task-assignment/cancel-terminal-transaction.ts:287: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|179|残す|一意制約・直列化競合が発生した際、再試行可能な衝突を誤分類すると再送を阻害し、DB詳細が応答に漏れるおそれがある。|src/control-server/persistence/cancel-terminal-application-repository.ts:155、src/control-server/persistence/cancel-terminal-application-repository.ts:655: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|194|残す|insert件数が1以外でも成功扱いすると終端適用記録の永続化を誤認する。|src/control-server/persistence/cancel-terminal-application-repository.ts:619、src/control-server/persistence/cancel-terminal-application-repository.ts:661: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|211|削除可|注入されたID factory自身が文字列のcauseを持つ例外を投げるケースで、通常の生成経路におけるDB競合・生情報の扱いは179と224で検証される。factory例外の同一オブジェクト保持は製品上の必要性を確認できない。|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:179、tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:224、src/control-server/persistence/cancel-terminal-application-repository.ts:684: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|224|残す|競合以外のDB障害で生のDB詳細を例外に残すと情報漏えいにつながる。179は競合時の戻り値であり代替にならない。|src/control-server/persistence/cancel-terminal-application-repository.ts:655、tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:179: 確認済み
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|239|未判定|エラーメッセージのコード別文言とfield優先規則を網羅するが、呼出元でこれらの全組合せが観測可能な契約か、また同じ安全性を検証する代替が不足している。|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:239、src/control-server/task-assignment/cancel-terminal-transaction.ts:273: 契約と代替の追加照合が必要
- CASE|tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts|259|残す|発行済みの再試行可能な終端エラーが汎用エラーに変換されると、呼出側が再試行可否を失う。|src/control-server/task-assignment/cancel-terminal-transaction.ts:273、src/control-server/task-assignment/cancel-terminal-transaction.ts:278: 確認済み
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|242|未判定|検証済み統合からRevert Requestを作りReservationを保持するケース。ただしcreateRevertRequestの製品側呼出を確認できず、現行dispatch経路で同じ保証を担う代替の照合が必要。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095、src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138、requirements/07-conflict-and-gates.md:333: 製品経路と代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|264|未判定|元PR番号・URL・commitと統合Evidenceが不一致ならdispatchしないケース。現行製品経路の同等照合箇所と代替テストが未確認。|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts:294、src/control-server/workflow/finalizer/revert-request-terminal.ts:1115: 製品経路と代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|308|未判定|不正なFinalizer receiptや障害を固定エラーで拒否するケース。現行製品経路がこのreceipt境界を使うか、障害時の代替検証が未確認。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1196、src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 製品経路と代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|338|未判定|直接base branchをrevertする要求をdispatch前に拒否するケース。現行のcommand生成経路で同じ禁止をどう保証するかの照合が必要。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1114、src/control-server/runner-transport/remote-cancel-transport.ts:152、requirements/07-conflict-and-gates.md:333: 現行経路の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|356|未判定|単なるCONFIRMED文字列を統合Evidenceとして信頼しないケース。現行製品経路のEvidence検証と代替テストの照合が必要。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1109、src/control-server/runner-transport/remote-cancel-transport.ts:248: 現行経路と代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|374|未判定|未確認時のReservation保持と、durable bindingに確認済みEvidenceを付けた後の終端判定を検証する。現行のDB mutationまで同じ条件を検証する代替の照合が必要。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1269、src/control-server/persistence/integrated-cancel-revert-terminal.ts:251、requirements/07-conflict-and-gates.md:333: DBを含む代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|431|未判定|複数の不完全・不一致Evidenceを拒否するが、全例でpost-Revert Evidence未添付のbindingを使うため、各Evidence検査まで到達した証明にはならない。各変異に対応した有効bindingを用いた代替が必要。|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts:431、src/control-server/workflow/finalizer/revert-request-terminal.ts:1269: 個別境界を検証する代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|464|未判定|選択した元統合のbranchとEvidenceが異なる場合のdispatch拒否。現行command生成経路の同等なbranch照合と代替テストが未確認。|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts:472、src/control-server/workflow/finalizer/revert-request-terminal.ts:1115: 現行経路と代替の追加照合が必要
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|495|未判定|例外を投げるProxyが内部のSnapshot不一致エラーを模倣するケース。Proxyは通常のJSON入力では生成できず、ヘルパーの製品内到達性と、固定拒否内容を要求する境界の有無が未確認。|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts:495、src/control-server/workflow/finalizer/revert-request-terminal.ts:1115: 到達性と拒否契約の追加照合が必要
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|37|統合後削除可|発行済みstaleエラーの識別と偽装拒否はclaimの分岐に影響する。230へ本物・偽物の識別に必要なassertionを移せば、独立したメタデータ全項目の検査を削除できる。|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:230、src/control-server/runner-transport/remote-cancel-transport.ts:195: 移管後の削除を提案
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|183|残す|post-Revert確認のSession・generation・担当Runnerを誤って受け入れると、別の主体の確認で取消を進める。|src/control-server/runner-transport/remote-cancel-transport.ts:232、src/control-server/runner-transport/remote-cancel-transport.ts:277、requirements/05-local-runner.md:141: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|230|残す|stale handoffだけをPAUSEDに変換し、偽装エラーやSession欠落を区別しないと、障害の隠蔽または不正なclaimにつながる。|src/control-server/runner-transport/remote-cancel-transport.ts:181: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|254|残す|未統合PRのclaimで対象branch・OID・Runnerを誤って配送すると別のremote操作を招く。2回目のEMPTYも検証する。|src/control-server/runner-transport/remote-cancel-transport.ts:78、src/control-server/runner-transport/remote-cancel-transport.ts:208: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|293|残す|統合済み対象をRevert Requestへ変換する際、commit・method・base branch等を誤ると別の変更を取り消し得る。254は未統合対象で代替にならない。|src/control-server/runner-transport/remote-cancel-transport.ts:152、requirements/07-conflict-and-gates.md:333: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|336|残す|handoffとbindingのProject・Task・Execution等が異なるかdispatch情報が欠落した際にcommandを発行すると誤対象操作の危険がある。|src/control-server/runner-transport/remote-cancel-transport.ts:78: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|364|残す|統合済みRevertのRunner観測をrepositoryへ渡せないと後続確認に必要な結果が失われる。確認済み扱いそのものを証明するテストではない。|src/control-server/runner-transport/remote-cancel-transport.ts:223: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|426|残す|古いdispatch attemptを受け付けず、固定のstaleエラーとして伝播する境界。230はclaim側でありResult側の代替にならない。|src/control-server/runner-transport/remote-cancel-transport.ts:223、src/control-server/persistence/remote-cancel-handoff-repository.ts:642、requirements/05-local-runner.md:143: 確認済み
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|473|残す|本番HMAC設定欠落で起動を拒否し、必要な設定を与えたruntime ownerが構築できることを確認する。実DB接続の成功を証明するものではない。|src/auth/server-production-runtime.ts:888、src/auth/server-production-runtime.ts:920: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|195|統合後削除可|Credential平文をDBに保存しない保証は実DB統合テストでも検証される。ただし43文字形式と発行envelopeのRunner・generationを代替側に明示してから削除する。|tests/integration/awop-07-12-r6-runner-authentication.test.ts:86、tests/integration/awop-07-12-r6-runner-authentication.test.ts:136、src/control-server/runner-transport/runner-authentication.ts:486: 移管後の削除を提案
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|209|残す|無効credential・無効Runnerは認証拒否し、DB等の依存障害は利用不能として区別する。障害を単なる認証拒否に隠すと復旧判断を誤る。|src/control-server/runner-transport/runner-authentication.ts:547、requirements/05-local-runner.md:48: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|241|残す|再接続で旧Sessionを閉じ、手動停止を維持し、異なるrestore generationを拒否する。DB統合の再接続検証だけでは全境界の代替を確認できない。|src/control-server/runner-transport/runner-authentication.ts:664、tests/integration/awop-07-12-r6-runner-authentication.test.ts:217、requirements/05-local-runner.md:58: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|268|残す|Credential更新の準備を中止した際に旧credentialを維持し、未採用の新credentialを拒否する。誤ると接続不能または不正な認証が起こる。|src/control-server/runner-transport/runner-authentication.ts:932、requirements/05-local-runner.md:48: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|318|残す|期限切れcredentialを接続に使えると失効期限が機能しない。|src/control-server/runner-transport/runner-authentication.ts:437、requirements/05-local-runner.md:48: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|329|残す|失効credential、別Runner、旧generation、終了済みSessionを個別に拒否しないと、古い主体の結果を受理し得る。|src/control-server/runner-transport/runner-authentication.ts:547、requirements/05-local-runner.md:141: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|357|残す|更新確定と再送で新credentialを有効にし旧credentialを拒否する。順序または再送処理を誤ると接続不能や旧credentialの継続利用につながる。|src/control-server/runner-transport/runner-authentication.ts:953、src/control-server/runner-transport/runner-authentication.ts:968: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|410|残す|新credential有効化が競合したとき、先行する旧credential失効がrollbackされなければRunnerが認証不能になる。fixtureによるtransaction模擬であり、実DBのrollback証明ではない。|src/control-server/runner-transport/runner-authentication.ts:968、tests/unit/awop-07-12-r6-runner-authentication.test.ts:134: 確認済み
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|439|統合後削除可|不正形式の接続・lifecycle要求を拒否しSessionを作らない境界は必要。実際にはcredential非露出を検査していないため、入力拒否とSession非作成を適切な認証境界テストへ移してから削除する。|tests/unit/awop-07-12-r6-runner-authentication.test.ts:439、src/control-server/runner-transport/runner-authentication.ts:664、src/control-server/runner-transport/runner-authentication.ts:1047: 移管後の削除を提案

## Findings

- 報告（未検証）: 観測: 現行production compositionはRemote Cancel transportとRunner authenticationを生成する一方、指定のC1テストが直接呼ぶcreateRevertRequestとevaluateRevertRequestTerminalについて、src内の製品呼出を確認できなかった。未使用と断定して安全な削除とするには、現行経路で要求を満たす代替の照合が必要。
- 報告（未検証）: 観測: C1の431行は全変異で未確認のbindingを共有している。各不正Evidenceを検査した結果として拒否されたとは、このテストだけでは判断できない。
- 報告（未検証）: 観測: C1ファイルはintegrationという配置でもメモリ内repositoryとFinalizer stubを使う。実DBの永続化・競合・rollbackを証明しない。
- 報告（未検証）: 観測: Runner認証の実DB統合テストはRUN_DATABASE_INTEGRATION=1が必要で、CIのcritical database gateに含まれる。実行なしやskipを成功とは扱えない。.github/workflows/ci.yml:65、tests/integration/awop-07-12-r6-runner-authentication.test.ts:13
- 報告（未検証）: 制約に従い、テスト、DB、実アプリ、外部サービスは実行・操作していない。提案した統合後削除は、移管したassertionを適切な環境で検証することが前提。

## Follow-up

- C1の現行Revert製品経路と、そのEvidence・branch・dispatch拒否を検証する既存テストを追加照合する。
- 431行の個別Evidence変異について、有効なpost-Revert bindingを基準に各検査へ到達する代替を確認する。
- 239行のエラーメッセージ契約と実際の呼出元・代替検証を確認する。
