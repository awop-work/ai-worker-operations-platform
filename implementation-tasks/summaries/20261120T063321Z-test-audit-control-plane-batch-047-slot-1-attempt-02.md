# test-audit-control-plane-batch-047 実行Summary

- Task: test-audit-control-plane-batch-047
- Worker: slot-1
- Attempt: b00e7322-7a86-4ad3-8a88-1d05a3b0083e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T06:33:21.188Z

## 実行結果

静的監査: tests/integration/request-intake-conversation.test.ts の test 宣言62件、ループ展開後150ケースを分類。ケース数は A=141、B=0、C=1、D=0、E=0、F=0、U=8。Aは重要な実境界・利用フローを保護する暫定評価であり、全リポジトリを網羅した重複不在の証明ではない。実行状況とテスト価値は別軸: 対象はPRの通常チェックから除外される一方、手動workflow_dispatchの専用DB gateで実行されるため、Dとは判定しない。コーディネーター指定基準は 926772ffe2e8b13644de942190671860012db6c7。現HEADの独立確認はしていない。以下の行番号はすべて tests/integration/request-intake-conversation.test.ts。

## 変更Path

- なし

## 検証

- 静的読み取り: 対象ファイル全2025行、package.json、CI workflow、DB gate bootstrap、gate除外ロジック: 実行なし。対象テストは実行していないため成功・失敗やCI実績は未確認。

## Findings

- 報告（未検証）: CI: package.json:44-45,52 の通常checkはDB gateを除外し、scripts/quality/database-gate-test-paths.ts:4-9,109-123,141-153 は workflow の登録を除外対象として収集する。.github/workflows/ci.yml:112-151 の request_intake_database_gate は workflow_dispatch のみ、check成功後に実行。tests/fixtures/pr-integration-database.ts:43-49 はRunner入力を要求し、tests/fixtures/request-intake-database.ts:9-23,39-50 は専用schemaで対象を実行し全pass・skipゼロを要求する。対象のbeforeは環境未設定ならskipではなく失敗する（:23-35）。CI実績は未確認。
- 報告（未検証）: 分類根拠: Aは実DB・production composition・HTTP/Runnerなどの観測された境界で、重要な認可、整合性、復旧、互換性または利用フローを守る。fixtureの認証は合成であり本物の認証系E2Eとは主張しない（:62-75）。B/Eには同じ入力・結果・故障を検出する具体的代替が必要だが確認できず採用しない。Fも旧名称だけでは互換不要と判断しない。
- 報告（未検証）: 193 A: WEB/CLIのcontinue、clarification、回答済み投影、immutable draft、approval待ち、再配信duplicateと未実行を検証。
- 報告（未検証）: 228 A: legacy textの可視性、並列・再起動後のexact replay、結果1件と状態不進行。
- 報告（未検証）: 243 A ×11: production rejects {membership, permission, role, session, generation, later-message, edited-history, binding, map-evidence-deleted, map-version-stale, map-evidence-other-kind} changes after dispatch。各変更後の拒否、APPLIEDゼロ、Task/Executionゼロ。例外種別は限定していない。
- 報告（未検証）: 273 A: lease期限切れおよび再取得後に旧tokenのcallbackを拒否し、新tokenで一度のみ適用、以後duplicate。
- 報告（未検証）: 296 A: 質問insertでDB triggerを失敗させ、状態・質問・APPLIEDのrollbackと再試行1件を検証。
- 報告（未検証）: 317 A: structured resultの並列再配信、再composition後duplicate、質問とAPPLIED各1件。
- 報告（未検証）: 329 A ×6: production denies {unanswered, foreign-repository, missing-evidence, version, foreign-owner, foreign-project} without applying a draft。unansweredは例外ではなく保留通知、owner/projectは直接read/accept境界、missing-evidenceは2回拒否とreceiptゼロを含む。全てdraft/versionゼロ。
- 報告（未検証）: 373 A ×2: transaction snapshot serializes concurrent {message, revocation} writer。DB transaction中の同時writer待機とAPPLIEDを検証するが、50ms待機によるスケジューリング依存がある。
- 報告（未検証）: 409 A: 保存済み同内容draftのdigest維持、重複draftなし、approval待ち。
- 報告（未検証）: 423 A: immutable version insert失敗でdraft・状態・audit・APPLIEDをrollback、再試行でversionとauditを作成。
- 報告（未検証）: 511 A: 保存済み会話を認証付きで読め、cookieなしの会話・request表示は404で私的値を返さない。
- 報告（未検証）: 531 A ×5: approval Runner result {matching historical ID, changed dependency, duplicate omitted IDs, concurrent delivery, concurrent differing graphs}。既存graphとの競合、重複省略ID、同一配信の冪等性、異なるgraphの同時admissionと単一plan/task/dependency/queueを検証。matching historical IDは名前に反しversion conflictを期待する。
- 報告（未検証）: 684 A ×2: {CODEX, CLAUDE_CODE} retained Runner連携。provider subprocessは合成、実Runner adapter/journal・production delivery・DB/表示を通しclarify→CLI answer→draft、再配信と非公開projectionを検証。
- 報告（未検証）: 768 A ×3: retained {broken JSON, invalid draft, legacy text-only} provider safe-stop。正常作成表示やdraftを出さず、安全な通知、会話からの不正出力排除と次回contextを検証。
- 報告（未検証）: 803 A ×2: retained Runner成功後に {membership, session} 失効し、production delivery到達を確認した上で拒否、質問/APPLIEDゼロ。
- 報告（未検証）: 829 A: 無効化された旧permission projectionがauthorized adminのclarification適用を阻害しない。
- 報告（未検証）: 840 A: reconnect後のcurrent sessionで保存済みcommandを再claimし、旧session拒否、結果を一度適用。
- 報告（未検証）: 856 A: reconnectでは最新WEB replyだけclaim、古いcommandは旧sessionのまま、次はEMPTY。
- 報告（未検証）: 879 A ×5: reconnect recovery refuses saved reply after {owner, membership, binding, generation, request-version} changed。ownerは特定unavailable error、その他EMPTY、resultゼロ。
- 報告（未検証）: 905 A: 別requestの質問への回答拒否とメッセージ・answeredAtのrollback。
- 報告（未検証）: 913 A: Runner待機中の回答をansweredとして保存し、answer commandを作らない。
- 報告（未検証）: 927 A: 先行answer結果をstale拒否し、最新draftで両質問解決、再配信duplicate、古いreplyはpending/claimされない。
- 報告（未検証）: 944 A: 未回答のためdraft保留、CLARIFYINGと通知、exact replay duplicate、pending解除。
- 報告（未検証）: 952 U: 名称はv2だがfixtureのsendはv3 context（:193-200と同じfixture）であり、この直接deliveryはimpactAnalysisも欠く。未投影Evidence自体を理由に拒否するか、他の先行検証で拒否するか例外無指定では特定できない。draft/version/receiptなしとreply非表示は検査。
- 報告（未検証）: 962 A: 実migration SQLを一時テーブルに適用し、project/request単位のansweredAt backfillとnotice check制約を検証。
- 報告（未検証）: 1026 A: v3で未mapの認可済みreference-only repositoryをassessmentに保持し、変更対象repositoryだけをimmutable versionに保存・再読込。
- 報告（未検証）: 1044 A ×9: v3 rejects {extra-target, unassessed, uncertain, stale-map, wrong-node, wrong-path, criterion-index, map-node-changed, permission-revoked} before immutable persistence。各拒否、draft/versionゼロ、状態維持。
- 報告（未検証）: 1084 A: v3にimpactAnalysisなしの結果はACCEPTEDだがSPECIFICATION_INVALID receiptとなり、仕様を保存しない。
- 報告（未検証）: 1128 A: impact metadataの保存・公開投影・反復再読込・結果再配信で状態やcommandが増えない。
- 報告（未検証）: 1151 A: 保存済みimpactがRunner offlineとsession交換後も読める。
- 報告（未検証）: 1162 A: legacy versionにimpactがない場合NOT_SAVEDを返し、追加commandを生成しない。
- 報告（未検証）: 1172 A ×14: saved impact is stale after {owner, foreign-request, foreign-project, older-version, request-version, generation, allowed, map, evidence, membership, role, catalog, binding, malformed} changes。いずれもSTALEかつ分析commandを追加しない。
- 報告（未検証）: 1203 A: restore generation切替後、保存済みimpactをSTALEとし追加commandなし。
- 報告（未検証）: 1224 A ×2: saved impact {metadata, receipt} DB trigger失敗でdraft/version/APPLIEDと状態をrollback、同一結果再試行で単一versionとCOMPLETEDを確認。
- 報告（未検証）: 1250 A: impactの不正map node参照により仕様とdraftを作成しない。
- 報告（未検証）: 1278 A: manual impactのreconnect、旧session拒否、current sessionで同一結果を1回適用しrequest不変。
- 報告（未検証）: 1305 C: project行lock中に直接DB insertを試し、特定FK名とlock timeoutで待機を検査する。実production挿入経路はlock解除後しか呼ばず、待機自体は特定の内部FK実装を直接固定する。DBレベル安全性の補助証拠ではあるが、このケース単独ではproduction競合経路を検出しない。
- 報告（未検証）: 1347 A: reconnect済みimpact結果の配信前に新分析をqueueすると古い結果を拒否しAPPLIEDなし。
- 報告（未検証）: 1368 A ×9: impact reconnect refuses old result after {latest-command, foreign-runner, membership, role, binding, generation, request-version, conversation, map} changes。claimのcurrent選択/EMPTYと旧結果拒否、APPLIED/versionゼロ。
- 報告（未検証）: 1407 A ×2: manual impact preserves {intake, approval waiting} state。function graph投影・分析結果・内部ID非露出とrequest/message/version不変。
- 報告（未検証）: 1447 A ×3: manual impact rejects result after {conversation, map, membership} changes、draft/versionなし。
- 報告（未検証）: 1461 A: manual impact開始で通常会話replyのpending表示を隠さない。
- 報告（未検証）: 1473 A ×2: 発行済みv{1, 2} context commandがv3 reader導入後もdraft保存可能という互換性。
- 報告（未検証）: 1490 A: 4200 files・140 symbolsのmapを実DBから取得し、64KiB超でも末尾参照を含む完全なcontextとimmutable draft保存を検証。高コストだが同等の大規模実境界代替は未確認。
- 報告（未検証）: 1528 A: 実DBでNOT_ANALYZED、DRAFT_PENDING_CONFIRMATION、CONFIRMED_MAP_UNAVAILABLEを区別し、未確認内容を漏らさない。
- 報告（未検証）: 1578 A: 普通のrequester messageで複数質問を解決し、draftを同一transactionに保存。
- 報告（未検証）: 1593 A ×2: ordinary answers on {CONTINUE, CLARIFYING} で既存質問を解決し、CLARIFYING時は新質問を残しdraftを作らない。
- 報告（未検証）: 1606 U ×7: ordinary question resolution {foreign-question, missing-question, missing-answer, prior-answer, supervisor-answer, question-created-later, stale-question}。draft/versionなし、質問とrequest状態を検査するが、:1627-1628 は成功も例外も許容し、例外内容も検証しないため各入力固有の拒否経路を確証できない。安全な保留と拒否のどちらも許す意図は未確認。
- 報告（未検証）: 1637 A: ordinary answerの質問解決とdraft/version/resultをDB insert失敗で一括rollbackし、retryで解決・version保存。
- 報告（未検証）: 1663 A ×9: approved plan ingress {revoked-member, left-member, downgraded-role, missing-catalog, unapproved-evidence, foreign-evidence, missing-evidence, stale-evidence} は拒否、{approved-evidence} は許可。task/plan/group/APPLIEDを各0または1で確認。
- 報告（未検証）: 1722 A ×2: fixed {CODEX, CLAUDE_CODE} ordinary conversation→A-only draft→requester approval→initial Task。別owner拒否、影響分析保存、実Runner連携、Task scopeを確認。CODEXのみreceipt trigger失敗時のatomic rollback後に再実行。
- 報告（未検証）: 1820 A: 未回答が残る場合、部分的な質問解決をrollbackしてdraft保存を止め、保留通知を表示。
- 報告（未検証）: 1839 A: Runner offline時に保存したreplyをUNSENTとして表示し、commandを作らない。
- 報告（未検証）: 1868 A: reply recovery IDLE readがmessage/commandを作成しない。
- 報告（未検証）: 1874 A: UNSENT retry、復帰後の並列retry、単一message/command、claim後COMPLETEDと再retryの冪等性。
- 報告（未検証）: 1898 A: 元POST idempotency key再利用時、context変更後もimmutable commandをreplayし、異なるbodyを拒否。
- 報告（未検証）: 1912 A ×2: pending reply survives {offline, session}、再retryでも同一operation/sessionと単一commandを維持。
- 報告（未検証）: 1926 A ×7: unsafe reply retry after {newer-message, request-version, membership, role, foreign-message, foreign-owner, generation} returns null and queues no command。
- 報告（未検証）: 1946 A: queue insert trigger失敗後も保存済みmessageはUNSENT、復旧後同一messageから単一commandを作成。
- 報告（未検証）: 1965 A ×2: approval待ちの普通のchatは {sends, retries UNSENT} ともintake contextを付けず、既存会話を保持。
- 報告（未検証）: 1988 A ×2: saved ANSWER {unique question retries, ambiguous association is UNCONFIRMED}。offline保存後の状態、retry可否、command数を検証。
- 報告（未検証）: 2007 A ×2: legacy {exact deterministic message association replays, unknown association fails closed}。PENDING/UNCONFIRMED、retry可否、単一message/commandを検証。
- 報告（未検証）: 宣言62件の内訳: 固定38件、動的宣言24件。動的ループの登録数は順に11,6,2,5,2,3,2,5,9,14,2,9,2,3,2,2,7,9,2,2,7,2,2,2＝112ケース。test内部の反復assert・再試行は別登録ではない。

## Follow-up

- Uの8ケースについて、検証の到達点・想定エラーとv2/v3互換要件を確認して再分類する。
- Aの削減候補を評価する場合は、同一境界・入力・観測結果・故障を覆う具体的代替テストを個別に照合する。
