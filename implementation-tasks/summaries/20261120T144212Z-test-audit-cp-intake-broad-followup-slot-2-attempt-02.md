# test-audit-cp-intake-broad-followup 実行Summary

- Task: test-audit-cp-intake-broad-followup
- Worker: slot-2
- Attempt: ba43653d-2570-4df3-a57b-764525cadc94
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:42:12.856Z

## 実行結果

読み取り専用で対象ファイルの全登録と生成パラメータを列挙し、観測・制約・候補を整理した。指定コミットのファイル内容と現在の作業ツリーが同一であることは検証できず、全代替テストの境界同値性も確認できていないため、分類は U を基本とする。テスト・ビルド・ネットワーク接続は実行していない。

## 変更Path

- なし

## 検証

- read-only source inspection: 対象ファイル全2024行、CI 条件、関連 fixture・unit test 登録・要件を静的確認。テスト・ビルドは依頼の制約により未実行。指定コミットとの同一性は未検証。

## Findings

- 報告（未検証）: 対象と根拠: tests/integration/request-intake-conversation.test.ts:1-2024 を静的に確認。要件は requirements/03-request-contract.md:70-88, 173-181, 187。以下の各セミコロン区切りは独立した登録、角括弧内はそれぞれ別登録の生成値を示す。原則 U は価値がないという意味ではなく、A の一意性、B/E の同値代替または F の互換性・動的参照を証明できないことを示す。
- 報告（未検証）: 共通境界・D: :23-36 はローカル awop_test の専用 schema を要求して失敗するガード。:39-107 は実 PostgreSQL、production composition、請求・配送を用いる一方、session 認証と初期 authorize は偽物であり、実ログイン・全 HTTP 経路を証明しない。:451-489 と tests/fixtures/request-intake-runner-process.ts:48-63, 135-193 は固定 Runner 子プロセス、実 adapter・journal を使用するが provider と fetch/IPC、credential・binding は合成であり、実 AI CLI、ネットワーク、実 credential を検証しない。
- 報告（未検証）: CI・D: .github/workflows/ci.yml:18-39 は通常チェックを DB 無効で実行し、:41-105 の PR critical DB リストに対象ファイルはない。:112-151 の専用 intake gate は workflow_dispatch のみで対象を明示。tests/fixtures/request-intake-database.ts:43 に別の bootstrap 指定がある。静的な選択条件であり CI 実行・合否は未確認。
- 報告（未検証）: :193 U: WEB→CLI、CONTINUE/CLARIFYING/ANSWER/DRAFT と evidence 投影、answered/read、承認待ち、再生成 composition で DUPLICATE、draft 1・task/execution 0。:683 系は Runner を加えるが入力・観測が異なる。
- 報告（未検証）:  :228 U: legacy text を2件の履歴として読み、並行配送の少なくとも1成功、再配送 DUPLICATE、APPLIED 1、状態不変を確認。両並行結果の成功は要求しない。:317 は structured question で別入力。
- 報告（未検証）:  :242-270 U 各11登録: [membership, permission, role, session, generation, later-message, edited-history, binding, map-evidence-deleted, map-version-stale, map-evidence-other-kind]。各変更後の配送拒否・APPLIED 0・task/execution 0、最後の3つは draft evidence 入力。:802 の retained Runner 失効は membership/session のみで配送入力と境界が異なる。例外種別・理由の検査なし。
- 報告（未検証）:  :273 U: DB reservation lease 期限と再取得の旧 token を拒否し callback 0、新 token で1、後の予約 DUPLICATE。unit/request-intake-result-ingress.test.ts:220 は token 失効類似だが DB 競合境界は未証明。:296 U: question INSERT 失敗時 lifecycle・question・APPLIED rollback、trigger 除去後に question 1。:317 U: structured 並行再送で1成功以上、再配送 DUPLICATE、question/APPLIED 各1。
- 報告（未検証）:  :328-369 U 各6登録: [unanswered, foreign-repository, missing-evidence, version, foreign-owner, foreign-project]。共通 draft/version 0・実行なし。unanswered は拒否ではなく通知入り履歴を観測、foreign-owner/project は read null と直接 control 拒否、missing-evidence は同じ入力を2回拒否し status・receipt 0、残りは配送拒否。:944 と :952 は似ているが入力・観測が完全一致しない。
- 報告（未検証）:  :372-405 U 各2登録 [message, revocation]: transaction 内で並行 writer が 50ms 未完了、解放後 APPLIED 1。D: 50ms は writer が実際に DB lock 到達済みである証明ではなく、遅延スケジューリングでも成立する。:409 U: 既存 draft と同一内容を提出し digest 不変・draft 1・承認待ち。:423 U: version INSERT 失敗で draft/version/lifecycle/audit/APPLIED を rollback、再試行 version 1・audit 増加。
- 報告（未検証）:  :511 U: 合成 session により保存された reply を観測後、cookie なし conversation/item GET が404で識別子・本文を含まない。:530-680 U 各5登録 [matching historical ID, changed dependency, duplicate omitted IDs, concurrent delivery, concurrent differing graphs]。既存 graph または並行 admission と Runner result の衝突・accepted・DB 件数を確認。historical ID と changed dependency は別の期待 conflict code、omitted ID は同一 graph 受理、concurrent delivery は1 accepted と applied 1、differing graphs は project lock の実待機を確認し勝者1・graph に対応した dependency 数。:919 の unit replay は fake repository の別境界。
- 報告（未検証）:  :683-766 U 各2登録 [CODEX, CLAUDE_CODE]: retained Runner の clarification、journal replay、CLI answer、draft、画面投影、impact 保存、再送 DUPLICATE と approval/task なし。:767-800 U 各3登録 [broken JSON, invalid draft, legacy text-only]: CODEX 合成 provider から SAFE_STOPPED、表示は安全な通知・原文非露出、draft 等ゼロ、次の context に停止通知を含めない。3つは1テスト内入力ではなく3登録。
- 報告（未検証）:  :802-827 U 各2登録 [membership, session]: retained Runner が SUCCEEDED を生成した後に失効し production delivery 拒否、question/APPLIED 0、状態不変。:242 の同種は合成 delivery かつ CONTINUE で代替同値未証明。:829 U: retired permission enabled=false でも admin reply 適用・question OPEN。permission 行の削除を拒否する :242 と異なる。
- 報告（未検証）:  :840 U: 新 session に同じ command を reclaim、旧 session 拒否、新 session 二重配送後 question 1。:856 U: reconnect は最新 WEB command のみ返し、古い command は旧 session のまま、次は EMPTY。:878-903 U 各5登録 [owner, membership, binding, generation, request-version]: reconnect claim は owner で RUNNER_UNAVAILABLE、他 EMPTY、receipt 0。generation は query/principal を1に変更するが current generation を切り替えてはいない。
- 報告（未検証）:  :905 U: 他 Request の question に answer を付けると message rollback、相手 question answeredAt null。:913 U: Runner PAUSED 時の回答は WAITING、answered=true、answer command 0。:927 U: 2回答中 earlier result は stale 拒否、latest draft で質問解決、replay DUPLICATE、古い command は pending/claim 対象外。:944 U: 未回答時 CLARIFYING 維持、version 0、安全な通知、duplicate・pending false。
- 報告（未検証）:  :952 U: ラベルは v2 だが fixture の :193-200 は現行 context 3、生成 delivery に impactAnalysis はない。未投影 evidence の二重拒否、draft/version/receipt 0、reply 非表示を確認するが、実際の拒否理由や v2 境界を断定できない。:328 missing-evidence は明示 impact を付け、同様に拒否・receipt 0 を観測するが history 非表示は未確認。
- 報告（未検証）:  :962 U: 同一 test 内で migration 2本を temp table に適用し、scope をまたがない earliest answer と resolved backfill、許可 notice の挿入と UNKNOWN の制約エラーを確認。migration の実際の既存 DB 全体での適用・互換性は未確認。
- 報告（未検証）:  :1026 U: A を変更、B を map なし REFERENCE_ONLY にして version repositories は A のみ、assessment を DB/store 読戻しで保持。:1043-1064 U 各9登録 [extra-target, unassessed, uncertain, stale-map, wrong-node, wrong-path, criterion-index, map-node-changed, permission-revoked]。各 draft 拒否、draft/version 0、REQUEST_INTAKE、実行なし。:242 binding は CONTINUE で別の入力。
- 報告（未検証）:  :1084 U: v3 で impact 欠落は ACCEPTED だが保存なし、APPLIED receipt に SPECIFICATION_INVALID。:1128 U: 保存 impact の metadata と投影、内部 mapNode 非露出、再読込・再配送で不変・追加 command なし。:1151 U: offline/closed session と session replacement 後も同じ保存 impact を返す。:1162 U: 旧 version の impact NULL で NOT_SAVED、command 増加なし。
- 報告（未検証）:  :1171-1202 U 各14登録 [owner, foreign-request, foreign-project, older-version, request-version, generation, allowed, map, evidence, membership, role, catalog, binding, malformed]。各変更後 read は STALE、command 増加なし、task/execution 0。generation は query のみ変更。:1203 U: 現 current generation 自体を切り替えた後の read STALE、command 増加なし、最後に復元。
- 報告（未検証）:  :1223-1249 U 各2登録 [metadata, receipt]: それぞれ impact 更新または APPLIED 更新で trigger 失敗、draft/version/APPLIED 0・state rollback、2回配送後 version 1・impact COMPLETED。:423 は version INSERT の別故障点。:1250 U: impact の不正 mapNode に対して配送拒否、draft/version 0。
- 報告（未検証）:  :1278 U: manual impact command を新 session に再取得、旧 session 拒否、新 session 二重配送、COMPLETED・APPLIED 1・request 不変。:1305 U: project FK の存在と project UPDATE lock に対する直接 insert の lock timeout、その後 analyze で command 1。D: 実際の reconnect result と競合する挿入を同時に実行するテストではない。
- 報告（未検証）:  :1347 U: reconnect で claim 後に新分析を queue すると旧結果は拒否、APPLIED 0。:1367-1404 U 各9登録 [latest-command, foreign-runner, membership, role, binding, generation, request-version, conversation, map]。claim の CLAIMED/EMPTY と旧 delivery 拒否、APPLIED/version 0。conversation/map では旧 command の claim 自体は許可しており、拒否は配送時。
- 報告（未検証）:  :1406-1444 U 各2登録 [false, true]: intake または approval 待ちで function graph を context に載せ、manual impact 結果の安全な投影と request/message/version 不変を確認。:1446-1458 U 各3登録 [conversation, map, membership]: manual impact の結果拒否・draft/version 0。:1367 の同名3ケースは reconnect も介するため同一境界ではない。:1461 U: manual impact 開始後も通常 reply pending が true。
- 報告（未検証）:  :1472-1487 U 各2登録 [v1, v2]: 既存 command を旧 context に書き換えて digest 再計算、draft 配送で承認待ち・version 1。旧応答互換は requirements/03-request-contract.md:181 に明記。:1490 U: 4200 files・140 symbols の大規模 map が切捨てなしで claim され末尾参照が draft に保存。:1528 U: 単一登録内の4入力状態 NOT_ANALYZED、DRAFT_PENDING_CONFIRMATION、証拠欠落、STALE を順次検査し未確定本文非露出。
- 報告（未検証）:  :1578 U: 通常メッセージで複数質問を解決し draft 1、answeredAt は null、resolvedAt を保存。:1592-1603 U 各2登録 [CONTINUE, CLARIFYING]: 既存2質問を解決し新規 open が0/1、draft 0。
- 報告（未検証）:  :1605-1635 U 各7登録 [foreign-question, missing-question, missing-answer, prior-answer, supervisor-answer, question-created-later, stale-question]: draft/version 0・想定 resolved 件数・CLARIFYING。D: try/catch は成功も許すため、タイトルの『rejects』を証明せず、receipt や理由も検証しない。:1637 U: version INSERT 故障で普通の回答解決と draft/APPLIED rollback、再試行で resolved 2・version 1。
- 報告（未検証）:  :1662-1719 U 各9登録 [revoked-member, left-member, downgraded-role, missing-catalog, unapproved-evidence, foreign-evidence, missing-evidence, stale-evidence, approved-evidence]。承認後 plan ingress で最後のみ受理し task/plan/group/APPLIED 各1、他は拒否して各0。:242 は intake delivery であり承認後 Task Plan ingress の代替ではない。
- 報告（未検証）:  :1721-1817 U 各2登録 [CODEX, CLAUDE_CODE]: retained Runner・通常回答・Aのみ draft・requester approval・初期 Task 作成。CODEX のみ APPLIED 更新失敗を注入し plan/task/group/APPLIED rollback 後再試行。各 provider の goal whitespace も異なる。:683 は承認前までで Task 作成を観測しない。:1820 U: 普通の回答による部分解決を含む draft は未回答で保留、open 2、draft 0、安全な表示。
- 報告（未検証）:  :1839 U: offline 保存 message の replyState UNSENT と command 0。:1868 U: IDLE の GET で message/command 0。unit/awop-09-21-c2-request-plan-control.test.ts:84-114 は同じ概念を fake で検査するが HTTP+DB の同値を確認していない。:1874 U: offline retry は UNSENT、復帰後並行 retry で message/command 各1、claim/結果後 COMPLETED、再 retry でも command 1。
- 報告（未検証）:  :1898 U: 元 POST key の再試行は context 変更後でも元 command と一致、別 body は拒否、message/command 各1。:1911-1924 U 各2登録 [offline, session]: PENDING/replyPending 維持、retry は既存 operation/session を保持、command 1。
- 報告（未検証）:  :1925-1945 U 各7登録 [newer-message, request-version, membership, role, foreign-message, foreign-owner, generation]: 直接 retryMessage は null、対象 project の command 0・task/execution 0。HTTP の拒否ステータスや理由は検査しない。:1946 U: command INSERT 故障時に UNSENT・command 0、復旧 retry で message/command 各1。
- 報告（未検証）:  :1964-1986 U 各2登録 [offline=false, offline=true]: 承認待ちの通常 chat は即時送信または UNSENT から retry され、REQUEST_MESSAGE に intake context がなく本人 message 2。:1987-2004 U 各2登録 [ambiguous=false, ambiguous=true]: 保存 ANSWER と question の一意対応なら UNSENT→retry 可、曖昧なら UNCONFIRMED→retry 不可、command 数を検査。:2006-2024 U 各2登録 [exact=true, exact=false]: legacy command の deterministic association ありなら PENDING/retry 可、ないなら UNCONFIRMED/retry 不可、command/message 各1。
- 報告（未検証）: 横断的な比較と未決: unit/request-intake-result-ingress.test.ts:24-39, 78, 133-220 および unit/awop-09-21-c2-request-plan-control.test.ts:84-161, 919-1027 は snapshot・検証・retry・graph の候補代替だが、DB transaction、入力、観測が必ずしも同じではない。したがって B/E を推奨せず、手動 impact 群についても requirements/03-request-contract.md:181 の UI 条件だけで API が到達不能・互換不要とは言えず F にしない。:952 の古いラベルと :1605 の弱い assertion は D であり、価値分類とは別。

## Follow-up

- 指定コミット 926772ffe2e8b13644de942190671860012db6c7 と調査対象ツリーの一致を読み取り専用で確認し、不一致なら指定コミットの blob を対象に再監査する。
- 候補代替の各入力・fault・観測・DB/Runner 境界を網羅的に照合し、U を A/B/C/E/F に確定する。特に manual impact の互換・動的参照、および同種の承認 ingress、retry と evidence ケースを確認する。
- 別作業として :1605-1635 の実際の拒否／安全停止と receipt の期待、:372-405 の DB lock 到達証拠、:952 のバージョン表示を確認する。
