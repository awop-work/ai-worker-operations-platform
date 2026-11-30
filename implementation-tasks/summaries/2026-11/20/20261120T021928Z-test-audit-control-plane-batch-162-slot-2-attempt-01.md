# test-audit-control-plane-batch-162 実行Summary

- Task: test-audit-control-plane-batch-162
- Worker: slot-2
- Attempt: 893cfd24-7989-4c04-ab50-0fb6a387cfa3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:19:28.414Z

## 実行結果

読み取り専用の独立監査。対象は静的な test 宣言23件、ループ展開後の登録26件。主分類は A:25、U:1、B/C/D/E/F:各0。A は記載した重要な振る舞いを守る暫定的な保持判断であり、リポジトリ全体で同一検出が存在しないことの証明ではない。テスト・外部接続は実施していない。指定ベースライン以降の変更を示す証拠は確認していないが、現HEADを独立検証していない。

## 変更Path

- なし

## 検証

- 静的調査: 対象ファイル、CI workflow、package.json、テスト探索・除外コード、関連仕様と同名 integration テストを閲覧: 完了。実テスト・コマンド実行および外部接続なし。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-5,18-39 の PR・手動 check は RUN_DATABASE_INTEGRATION=0 で npm run check を実行し、package.json:51-55 と tsconfig.control-plane-tests.json:154-155 が本 unit ファイルをコンパイル対象に含める。scripts/quality/run-compiled-tests.ts:44-60,71-122 がコンパイル済みテストを探索し、scripts/quality/database-gate-test-paths.ts:126-152 の除外は integration パスに限る。同名の integration ファイルは .github/workflows/ci.yml:112-151 の手動 DB gate に別途登録されている。したがって静的には全26件が通常 check の対象で、skip 条件は対象ファイルにない。CI成功・実行実績は未検証。実行状況と価値分類は独立し、実行対象であることは A の根拠でも実行成功の証明でもない。
- 報告（未検証）: 仕様根拠: requirements/02-project-access.md:89 は現在の権限、本人、Runner、状態と Version の確認を要求し、requirements/03-request-contract.md:70-72,193 および requirements/09-interface-and-artifacts.md:113,136 は CLI による Request・承認と認可を要求する。以下の行番号はすべて tests/unit/cli-chat-intake.test.ts。各 A は対象の実際の assertion と境界についての判断であり、別層のテストが一部重複する可能性は残る。
- 報告（未検証）: 16 A — start validates initial text and rejects client-selected Request or actor identity: 正常 projectId と requestId、requesterUserId、actor の偽装、空白 text、負の restoreGeneration を拒否。5入力は1登録内の反復であり5件の追加 test ではない。
- 報告（未検証）: 23 A — context requires an explicit Request and approval requires immutable version and decision: context の requestId 欠落、正常 APPROVE、AUTO decision、負の expectedVersion、0 contractVersionNumber、version 2 の拒否。4入力は同一登録内。
- 報告（未検証）: 99 A — concurrent intake/restart replay retains one Request, message and CLI command; changed text conflicts: 2つの CLI instance の並行開始、単一 Request/message/command、CLI entryPoint、状態変更後の同一 operationId replay、変更 text の reject。Map fixture と fake ports なので実 DB の原子性・プロセス再起動は証明しない。
- 報告（未検証）: 112 A — resume returns private conversation without creating Tasks or a missing Request: メッセージと NOT_CREATED plan、missing Request・別 project・owner・session・runner・generation の stale、Request数維持。plan は stub、Task不作成の実 DB 検証ではない。
- 報告（未検証）: 126 A — context rejects each stale Runner binding before reading conversation data: project、requester、runner、runner owner、binding project、binding runner、REVOKED、session、generation の9不一致で stale かつ history read なし、ALLOWED で成功。9値は1登録内。
- 報告（未検証）: 151 A — revocation, withdrawn replay and stale contract approval fail without mutations: missing contract で unavailable・approve 呼出しなし、認可失効後の start/context 拒否、WITHDRAWN 後の replay/context 拒否と件数維持。
- 報告（未検証）: 166 A — PAUSED intake saves the Request and returns the existing waiting outcome: WAITING、Request/message 各1、command 0。
- 報告（未検証）: 166 A — OFFLINE intake saves the Request and returns the existing waiting outcome: 同上、別の runner 状態。166行の1宣言が [PAUSED, OFFLINE] の2登録に展開。
- 報告（未検証）: 178 U — production routes reject malformed/oversized intake and return sanitized errors: start/context/approval の3 route × malformed JSON・256 KiB超で400、正常 start で503 と安全な body を期待。無設定 runtime に依存する503の前提・他テストの runtime 共有影響を静的証拠だけで十分に確定できず、実運用での unavailable 境界の独自性も未確定。route反復は1登録。
- 報告（未検証）: 188 A — route authentication fails closed before intake mutation: bearer欠落で401・Request未作成、verifyRequest が呼ばれれば失敗する fixture。
- 報告（未検証）: 197 A — null authentication fails closed before intake mutation: bearerあり verifyRequest が null の場合、401・RUNNER_AUTHENTICATION_FAILED・Request未作成。188とは認証入力が異なる。
- 報告（未検証）: 211 A — intake route preserves response bodies and failure ordering: 入力不正を認証前に400、正常 start の200・version/requestId/SENT・wrapperなし、認可失効 context の409、承認能力不足503と Request数維持。
- 報告（未検証）: 241 A — intake route keeps dependency exception classification: 直接 REQUEST_PLAN_CONTROL_STALE は409、causeに埋めた同 code と property access が投げる Proxy は安全な503。例外3種は1登録内で、機密詳細をレスポンスへ出さない境界を確認。
- 報告（未検証）: 258 A — explicit immutable approval returns actual Approval, replays after restart and rejects changed/revoked input: 変更 version/decision の拒否、実返却 approvalId、replay・HTTP body、expectedVersion変更拒否、認可失効と write 1回。decision の永続化は fixture Map に委ねており実 DB や実再起動の証明ではない。
- 報告（未検証）: 367 A — durable APPROVE records one immutable audited decision and validates restart replay: APPROVED 遷移、同一 approvalId replay、decision/expectedVersion/contractVersionNumber/sessionId/requestId の5変更を拒否、approval/audit 各1と version 4。
- 報告（未検証）: 367 A — durable REJECT records one immutable audited decision and validates restart replay: 上記と同じ再送・変更拒否で REJECTED と CLARIFYING を検査。367行1宣言は [APPROVE, REJECT] の2登録。transaction はメモリ上の模擬実装で DB durable 保証の証明ではない。
- 報告（未検証）: 382 A — decision failure before persistence rolls back and retry records one decision: approval create 前に注入した失敗後、approval/audit 0・version 3、再試行と replay で approval 1。
- 報告（未検証）: 382 A — decision failure after persistence rolls back and retry records one decision: audit append 時の失敗後の同じ rollback/retry 検査。382行1宣言は [before, after] の2登録。rollback は fixture が手作業で実装しており実 DB transaction の保証とは区別する。
- 報告（未検証）: 393 A — approval waiting survives restart and retries dispatch without another decision: OFFLINEで WAITING・command 0・approval 1、AVAILABLEで SENT・command 1、次回 REPLAY・approval 1。instance 再生成とメモリ fixture でありプロセス再起動の証明ではない。
- 報告（未検証）: 412 A — CLI rejection returns persisted decision, null dispatch and no Tasks: REJECTED、receipt null、NOT_CREATED と空 tasks、commandなし、CLARIFYING、replay の approvalId と approval 1。Task表示は stub、実 DB 不作成は未検証。
- 報告（未検証）: 430 A — missing owner conversation or approved contract capability fails closed: owner conversation capability欠落、および APPROVED request で approved contract capability欠落の場合の stale。
- 報告（未検証）: 446 A — CLI approval preserves failure classification when authorization or the decision store is unavailable: authorization未提供で store unavailable、denyで NOT_FOUND かつ store非生成、許可後に decideCli 欠落なら invariant violation。store生成数は fail-closed の補助証拠。
- 報告（未検証）: 486 A — owned approved reads preserve private read guards and deny foreign or withdrawn history: approved record の public read と owned conversation/history/approved version の区別、他人と withdrawn の拒否、他人は projectionへ進まない。
- 報告（未検証）: 519 A — turn submission and result polling require the same owned conversation capability: 所有 conversation が null の send/read と capability 欠落の read が stale、message/command 件数維持。
- 報告（未検証）: 535 A — conversation failures map to safe responses and reject forged causes: 実際の invalid/stale/unavailable の status、auth error 401、3種の偽造 cause と hostile Proxy の503、偽造時の安全な body。563行の code map と一部重複するが、実エラー経路と偽造 cause は別の入力境界。
- 報告（未検証）: 563 A — conversation errors preserve their HTTP status and safe response code: 401/400/409/503 の全列挙 code と body、および未知 code の安全な503。各 code は単一登録内の反復で、535行はこの一覧全体の同じ入力を検査しない。
- 報告（未検証）: 代替候補との区別: tests/integration/cli-chat-intake.test.ts:50,74-91,137-151 は実DBで並行開始・replay・認可失効を一部検査するが、同ファイル:18 の opt-in と .github/workflows/ci.yml:112-151 の手動 gate に依存し、unit の全入力・assertion と実行条件を共有しない。したがって同一の安定代替として B にせず、実DB保証を unit に置換する E にもしていない。
- 報告（未検証）: 限定事項: assertions 内のループは登録件数に加算していない。厳密な全リポジトリ横断の重複不在や実行結果は確認していない。A は各 case に少なくとも1つ重要な検査があるとの判定であり、case 内の各 assertion が全て一意という意味ではない。

## Follow-up

- 178行の正常 start が503になる runtime 前提、CIの状態共有、および同等の安定した route テストの有無を、必要に応じて実行可能な環境で確認する。
- A判定の個々の assertion を削減する場合は、同一入力・出力・故障モードおよび実行条件を備える代替テストを別途特定する。
