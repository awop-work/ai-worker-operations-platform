# test-audit-cp-intake-broad-followup 実行Summary

- Task: test-audit-cp-intake-broad-followup
- Worker: slot-1
- Attempt: 304724e7-f4c4-4e92-af42-22260b8989d9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:35:10.867Z

## 実行結果

読み取り専用で対象ファイルの全登録と生成パラメータを棚卸しした。重要な境界を特定したが、全ケースについて別テストとの同等性と指定コミットの内容を独立に確認できていないため、削除候補の確定は保留する。テスト・ビルド・ネットワーク操作は実行していない。

## 変更Path

- なし

## 検証

- read-only source inspection: 対象ファイル全2025行、登録一覧、CI、package.json、Runner fixture、DB bootstrap、および関連要件を静的に確認。実行・テスト・ビルドは未実施。

## Findings

- 報告（未検証）: 観察: ファイル参照はすべて control-plane の tests/integration/request-intake-conversation.test.ts。生成ループの各値は別々の test 登録であり、単一テスト内の複数入力とは区別する。以下の U は価値がないという意味ではなく、代替や固有性を十分確認できないことを意味する。
- 報告（未検証）: CI・境界: .github/workflows/ci.yml:112-151 では対象専用 DB gate は workflow_dispatch のみ。PR の critical_database_gates の明示リストにはない（同:41-105）。package.json:45-52 は通常 check が database-gate 除外を使用する。tests/fixtures/request-intake-database.ts:9-50 は専用 schema・migrate・単一 concurrency と全件成功を要求する。これは設定の静的読解であり実行結果ではない。
- 報告（未検証）: 境界: 対象:23-37,62-76 は実 PostgreSQL/Prisma と production composition を使う一方、ユーザー認証・入口の認可は synthetic。実際の Runner を呼ぶケースでも tests/fixtures/request-intake-runner-process.ts:48-63,170-193,232-275 は固定 runtime と子プロセス、synthetic provider、fake fetch/IPC を使い、実 AI provider、実 HTTP socket、実資格情報を検証しない。
- 報告（未検証）: 193 A: WEB→CLI 継続、質問、回答前後の投影、draft/version、duplicate、Task/Execution 不在。228 A: legacy text、並行 exact replay、APPLIED 1、状態維持・履歴 2。後者の並行結果は少なくとも一つ成功を確認するだけで全結果の正しさは検証しない。
- 報告（未検証）: 243 U: membership、permission、role、session、generation、later-message、edited-history、binding、map-evidence-deleted、map-version-stale、map-evidence-other-kind の11登録。各変更後の拒否、APPLIED 0、実行なしを確認するが拒否理由は未限定。829 の disabled permission は削除とは入力・期待が異なる。
- 報告（未検証）: 273 A: 実 DB reservation の期限切れ・再取得で古い token の callback 不実行、新 token の一回実行と duplicate。296 A: 質問 insert 障害時の状態・質問・APPLIED rollback と retry。317 U: 並行 structured delivery の question/APPLIED 1 と再起動 duplicate；296 は故障回復で同一境界ではない。
- 報告（未検証）: 329 U: unanswered、foreign-repository、missing-evidence、version、foreign-owner、foreign-project の6登録。draft/version 0 と実行なし；unanswered は拒否ではなく保留文表示、foreign-owner/project は read と control 直接呼出、missing-evidence は同一 result を2回拒否・receipt 0。944、952 は重なるが期待観察が完全に一致しない。
- 報告（未検証）: 373 U: message、revocation の2登録。DB transaction を保持中に並行 writer が50ms完了しないことと APPLIED 1；スケジューリング待ち時間依存で D の検出限界もある。409 U: 既存 matching draft の digest と count 維持、approval 待ち。423 A: version insert 障害で draft・状態・audit・APPLIED rollback と retry。
- 報告（未検証）: 511 A: session cookie なしの conversation/item GET が404で識別子・本文を含まない。ただし fixture authentication が synthetic のため実セッション検証全体ではない。
- 報告（未検証）: 531 U: matching historical ID、changed dependency、duplicate omitted IDs、concurrent delivery、concurrent differing graphs の5登録。前2者は異なる conflict code と未適用、残りは受理・並行勝敗・plan/task/group/dependency/queue 件数を検査。異なる graph の並行例は DB lock 待機も確認する。
- 報告（未検証）: 684 U: CODEX、CLAUDE_CODE の2登録。synthetic provider を通す retained Runner の質問→CLI answer→draft、画面投影、journal replay、version/impact と実行なし。1722 は同 provider でも通常回答・承認後 Task まで進むため同一観察ではない。
- 報告（未検証）: 768 U: broken JSON、invalid draft、legacy text-only の3登録。SAFE_STOPPED、表示上の安全な通知、draft/version/question なし、次の context に元の不正応答がないこと。803 U: membership、session の2登録は Runner 成功後に失効させ、production delivery 到達・未適用を確認；243 の直接配送とは Runner 境界が異なる。
- 報告（未検証）: 829 U: disabled permission projection でも admin の質問結果が APPLIED・CLARIFYING。840 A: session 更新で同 command を再取得し旧 session を拒否、再配送して質問1件。856 A: 最新 Web command のみ再取得、旧 session 維持、次 claim EMPTY。
- 報告（未検証）: 879 U: owner、membership、binding、generation、request-version の5登録。owner は RUNNER_UNAVAILABLE、その他 EMPTY、receipt/実行なし。840/856 は正常回復、1368 は impact 操作であり単純な代替でない。
- 報告（未検証）: 905 A: 他 Request の質問への answer を拒否し message と answeredAt を rollback。913 U: Runner paused 中の answer は WAITING・answered・answer command なし。927 U: 古い結果拒否後、最新 draft が2質問を閉じ duplicate、pending false・claim EMPTY。944 U: 未回答で draft 保留、通知、duplicate と pending false；329 unanswered より観察が広いが同等代替は未確定。
- 報告（未検証）: 952 U: 名称は v2 だが fixture の送出 context は :193-199 および :1084-1091 で v3 を確認しているため名称だけで v2 coverage と判断できない。未投影 Evidence で2回拒否、draft/version/receipt なし、返信非表示。329 missing-evidence と重複候補だがこちらには表示非漏出がある。962 A: 2 migration を一つの登録内で temp table に適用し、project/request 境界、最古 answer、resolved、許可 notice と CHECK 違反を確認。実 migration 全履歴の検証ではない。
- 報告（未検証）: 1026 U: reference-only repository を保存対象外にし assessments と再読込を確認。1044 U: extra-target、unassessed、uncertain、stale-map、wrong-node、wrong-path、criterion-index、map-node-changed、permission-revoked の9登録。各拒否で draft/version 0、状態維持；拒否の発生箇所や理由は限定しない。
- 報告（未検証）: 1084 A: v3 impact 欠落は transport ACCEPTED だが SPECIFICATION_INVALID の APPLIED receipt を残し、仕様を書かない。1128 U: 保存済み impact の内容・安全投影、再読込、再配送後に version/request/command 不変。1151 U: offline と session replacement の2操作は単一登録、結果不変。1162 A: legacy null impact は NOT_SAVED で command を作らない。
- 報告（未検証）: 1172 U: owner、foreign-request、foreign-project、older-version、request-version、generation、allowed、map、evidence、membership、role、catalog、binding、malformed の14登録。共通で STALE、command 数不変、実行なし。1203 は実 current generation を切り替えるため、1172 generation の入力値変更とは異なる。1203 A: restore 後の旧結果 STALE・追加 command なし。
- 報告（未検証）: 1224 U: metadata、receipt の2登録。異なる DB trigger 障害で draft/version/APPLIED rollback、再試行後 COMPLETED・version 1。423 は version insert 障害であり同じ故障点ではない。1250 U: impact の不正 mapNodeId を拒否し draft/version なし；1044 wrong-node は contract assessment の別フィールド。
- 報告（未検証）: 1278 A: manual impact reconnect で旧 session 拒否、再束縛結果を重複配送して APPLIED 1、request 不変。1305 U: project FK と lock timeout により command insert が保護されること、解放後に PENDING；FK 物理実装依存で D の限界もある。1347 U: 再取得後に新分析を追加すると古い結果拒否・未適用。
- 報告（未検証）: 1368 U: latest-command、foreign-runner、membership、role、binding、generation、request-version、conversation、map の9登録。最新 command/会話/map の場合は claim 自体は成功、旧結果の delivery を全ケース拒否し未適用。1447 は reconnect を経ない別境界。
- 報告（未検証）: 1407 U: awaiting=false/true の2登録。current function graph を context に含め、manual impact の安全投影、request/message/version/map 不変。1447 U: conversation、map、membership の3登録は manual impact 結果拒否・仕様未作成。1461 U: manual impact の PENDING が通常会話の pending を隠さない。
- 報告（未検証）: 1473 A: v1、v2 の2登録。保存済み command を旧 context に変更し digest を再計算した上で v3 reader が draft を受理する互換性。requirements/03-request-contract.md:181 は既存旧 Runner 応答の受入を明記するので F と推定しない。1490 A: 4200 file・140 symbol を一つの登録で用意し、64KiB 超 snapshot の末尾参照が immutable draft に残る。requirements/03-request-contract.md:88 の完全 snapshot 要件に対応。
- 報告（未検証）: 1528 U: 未解析、未確定 draft、証拠欠落、stale の各入力は一登録内；理由区別、未確定本文非投影。requirements/03-request-contract.md:90 と対応。1578 U: 通常発言で2質問解決と draft 保存、legacy answeredAt 非生成。1593 U: CONTINUE、CLARIFYING の2登録で既存質問解決、後者のみ新質問、draft なし。
- 報告（未検証）: 1606 U: foreign-question、missing-question、missing-answer、prior-answer、supervisor-answer、question-created-later、stale-question の7登録。draft/version 0、予期した RESOLVED 件数、CLARIFYING を確認。ただし :1627-1628 は成功も例外も許すため、タイトルの『rejects』自体や特定理由を検出しない D の限界がある。1637 A: 通常回答の質問解決と draft/version/receipt が version insert 失敗時に一括 rollback、再試行で解決。
- 報告（未検証）: 1663 U: revoked-member、left-member、downgraded-role、missing-catalog、unapproved-evidence、foreign-evidence、missing-evidence、stale-evidence、approved-evidence の9登録。approval 後 plan ingress の拒否または受理に応じ task/plan/group/APPLIED が0または1。一般 intake の失効ケースとは承認済 plan 作成境界が異なる。
- 報告（未検証）: 1722 U: CODEX、CLAUDE_CODE の2登録。通常会話→Aのみの draft→Requester 承認→initial Task を retained Runner と production DB で確認。CODEX のみ receipt 故障注入・rollback を含み、両 provider は等価な入力ではない。1820 U: 部分 resolution を含む draft を未回答により保留し両質問 OPEN、通知表示。944 は単一未回答で部分 resolution rollback を検査しない。
- 報告（未検証）: 1839 U: offline 保存は UNSENT と message ID、command 0。1868 U: IDLE read で message/command 0。1874 A: offline→明示 retry→並行 retry→PENDING→COMPLETED、message/command 各1。1898 U: 同 POST key 再送で immutable command を維持し変更本文を拒否。
- 報告（未検証）: 1912 U: offline、session の2登録。pending を維持し retry 後も同一 operation/session、command 1。1926 U: newer-message、request-version、membership、role、foreign-message、foreign-owner、generation の7登録。直接 retryMessage が null、command 0、実行なし。HTTP エラー表現や拒否理由は検証しない。
- 報告（未検証）: 1946 A: queue insert 障害時に同一 message を UNSENT として保持し retry 後 command 1。1965 U: offline=false/true の2登録で approval 待ち後の通常会話に intake context がなく、offline では retry。1988 U: ambiguous=false/true の2登録で保存 answer の一意な関連付けは retry、曖昧なら UNCONFIRMED・拒否。2007 U: exact=true/false の2登録で legacy の決定的関連付けは PENDING/replay、それ以外は UNCONFIRMED・拒否。
- 報告（未検証）: 要件根拠: requirements/03-request-contract.md:70-78 は Web/CLI、本人の保存回答と質問照合、未回答停止を規定。:86-90 は Evidence と Map 境界、:132-134 は未承認 Request と会話の非公開、:173-181 は repository 判定と影響分析の同時保存・古い結果・互換性を規定する。
- 報告（未検証）: 未完了: 同一障害・入力・観察を満たす代替を対象外テストまで個別に追跡していないため B/E は確定していない。動的参照・互換性の全面調査も未了のため F は付けない。現 worktree は提示された開始時 commit 情報と整合するが、指定 SHA そのもののファイル内容を git object から検証していない。C も証拠不足で付けない。

## Follow-up

- 指定 SHA の対象ファイルを読み取り専用で照合し、U の各登録について unit/API/他 integration の代替を入力・観察・障害・実境界単位で比較する。
- 削除や統合を検討する場合は D の検出限界を修正対象として別途評価し、旧 command、移行、動的参照と CI 選択を確認する。
