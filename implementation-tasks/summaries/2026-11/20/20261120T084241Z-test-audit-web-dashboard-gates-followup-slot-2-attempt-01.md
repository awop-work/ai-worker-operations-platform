# test-audit-web-dashboard-gates-followup 実行Summary

- Task: test-audit-web-dashboard-gates-followup
- Worker: slot-2
- Attempt: 4538b9d5-9c6f-43bb-80e6-1b874733ef96
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-20T08:42:41.363Z

## 実行結果

静的調査のみ。対象の登録テストを列挙し、境界と観測を評価した。実行結果はない。既存代替の全入力・失敗条件の照合と正式Ticketの個別確認は未完了のため、重複・削除判定を確定できないケースはUとした。

## 変更Path

- なし

## 検証

- 静的確認: 対象2ファイル、Web CI・package/tsconfig、render harness/loader、関連test登録名、requirements該当箇所: 実施。テスト・コマンド実行や外部接続は契約により行っていない。

## Findings

- 報告（未検証）: 共通: Aは当該ブラウザー境界の重要な検出を示す暫定評価であり、Control Planeの認可・原子性・冪等性の実証ではない。Uは必要性または同一境界の代替を確定できない。B/E/Fは要件を満たす証拠が足りず付与しない。Dは価値とは別の検出力上の問題。
- 報告（未検証）: CI: .github/workflows/ci.yml:59-71 は npm run check の後に dist-test/tests の深さ2以上の *.test.js を収集する。package.json:16-17 の test は tsconfig.test.json で tests/**/*.ts をコンパイル後、トップレベルのみ実行するため対象2ファイルは後段の find により選択される設計。tsconfig.test-render.json:1-10 は追加の TSX コンパイル。成功したCI実行の記録は確認していない。
- 報告（未検証）: 境界: tests/project-dashboard/render-harness.ts:12-24 はReact静的マークアップと同期effect、render-loader.ts:86-115はAPI・Next・Reactを置換。human-gates/render.integration.test.ts:557-558 のイベント試験は実handlerだがshimとmock APIを介し、ブラウザーのスケジューリング・focus・HTTP・server認可は検証しない。human-gates/logic.test.ts:44-98 は同じ概念の純粋関数を検証するがHTMLやhandlerとは入出力・失敗観測が異なり自動的なBではない。
- 報告（未検証）: logic.test.ts:58 A: canonical HTTPS PR URL成功、HTTP・資格情報・query・fragment・大文字ホスト・番号不一致・0・null拒否。render.integration.test.tsx:451,471 は表示リンクを観測するが同一invalid入力群は未照合。
- 報告（未検証）: logic.test.ts:75 A: title/overview/ID検索とProject・WAITING絞り込みをID配列で検証。render.integration.test.tsx:288 はProject task listを対象とするが同一クエリ・状態の組合せは未確認。
- 報告（未検証）: logic.test.ts:101 U: ALL+全state配列および各filter labelとstate labelの一致。両定数の同時欠落は検出できず、実表示の代替との一致は未確認。
- 報告（未検証）: logic.test.ts:109 A: 自分の未完了のみ、DONE/CANCELED/他人/null ID除外。render.integration.test.tsx:337,361 は画面境界で関連するが同じ4件の入力を使うか未確認。UI projectionは認可そのものではない。
- 報告（未検証）: logic.test.ts:130 U: Gate・Map・操作・理由ラベル14種類とunknown fallbackの文字列。画面の同入力・同出力代替を照合できていない。
- 報告（未検証）: logic.test.ts:146 U: cleanup固定表題・2操作とoperation state/null表示。render.integration.test.tsx:1212,1238 はcleanup状態の画面検証だが全入力・表示の同一性未確認。
- 報告（未検証）: logic.test.ts:154 A: server ALLOWED/DISABLED/nullおよび終端でAVAILABLE/BLOCKED/UNKNOWN/UNAVAILABLE、理由・解除条件。requirements/09-interface-and-artifacts.md:67,75 は着手可否と理由を要求。render.integration.test.tsx:414は近い画面境界だが同ケース集合は未確認。
- 報告（未検証）: logic.test.ts:210 U: Runner・Artifact・Evidence・Validationの表示変換とunknown fallback、参照生成自体は検証しない。画面側の同一値は未照合。
- 報告（未検証）: logic.test.ts:221 A: ANSWER/USER_DECISION_REQUIRED、担当者、PROVIDE_ANSWER、session unavailable/stale/delivery failureのコードと英語文、RUNNER_RECONNECT、既存日本語の表示と内部コード非露出。render.integration.test.tsx:650,700は同領域だが全文字列を一致比較していない。
- 報告（未検証）: logic.test.ts:273 A: 一致時許可、canConfirm false・証跡欠如・stale snapshot・remote SHA変更・Runner nullを拒否しstale理由も検査。requirements/04-workflow.md:158,243の照合に関連するUI guardでありserverのstale拒否は未実証。
- 報告（未検証）: logic.test.ts:350 A: status CONFIRMED、reconfirmation false、REVIEWをstate changed、候補なし・選択不可・baseBranch変更・expected候補なしをcandidate changedとして拒否。実送信やserver判定とは別境界。
- 報告（未検証）: logic.test.ts:378 U: integration/mapのdecision kind、matchedのみなら空、選択・選択解除・空白拒否。render.integration.test.tsx:1114,1203は表示が近いがtoggleなど同一観測未確認。
- 報告（未検証）: logic.test.ts:402 A: approval成功、証跡欠如、RETURN情報欠如・完備、baseMapVersion変更理由と拒否。render.integration.test.tsx:1429,1748は送信/復帰に近いが同一入力を全て検出するか未照合。
- 報告（未検証）: logic.test.ts:450 U: RETURN text trim、requiredEvidenceの値と参照同一性、APPROVE/REJECTにRETURN欄なし、空白証跡拒否。配列参照同一性は利用者に見える契約と確認できずC候補、payload値は境界上の意味あり。
- 報告（未検証）: logic.test.ts:481 U: APPROVAL_MISSING、MAP_VERSION_CHANGED、MATCHING_CHANGED、EVIDENCE_REQUIRED、GATE_REQUIRED、GATE_VERSION_REQUIRED、CURRENT_APPROVER_REQUIRED、ACTION_UNAVAILABLE、COMMENT_REQUIRED、RETURN_REQUIREMENTS_REQUIREDの優先順位を返す。後続getterの未読2件は私的短絡順序でC候補だが表示上の優先順位は別途検討。
- 報告（未検証）: human-gates/render.integration.test.ts:66 A: non-approverの待機文と判断操作非表示。logic.test.ts:44はactorの論理値であり実HTMLではない。D併記: 非表示assertの文字列は実際のform文言と一致することを確認しておらず、誤表示検出は限定的。
- 報告（未検証）: human-gates/render.integration.test.ts:77 A: 現承認者の判断フォーム、選択とdisabled表示。disabledはHTML全体の任意要素にマッチし対象ボタン限定ではないためD。
- 報告（未検証）: human-gates/render.integration.test.ts:88 A: RETURN既存4条件の表示、追加入力なし、comment存在、details初期閉鎖。requirements/07-conflict-and-gates.md:303の不要入力を強制しない条件に対応。実際のRETURN送信は未実施。
- 報告（未検証）: human-gates/render.integration.test.ts:112 A: APPROVE以外のREJECT/RETURN/ESCALATEをdisabled、comment必須ARIAを検査。表示制御のみでserver認可は未検査。
- 報告（未検証）: human-gates/render.integration.test.ts:127 U: 判断対象・理由・解除・根拠・履歴・次操作・担当者、ID非表示、formContext前後、preなし。:302は異なる順序とfixtureなので完全代替ではない。
- 報告（未検証）: human-gates/render.integration.test.ts:166 A: SPECIFICATION_CONFLICTの推奨・根拠・元Requester・Project内Task/Map/Requestリンク・内部code非表示。requirements/07-conflict-and-gates.md:154-168の判断材料に対応。
- 報告（未検証）: human-gates/render.integration.test.ts:239 A: conflict projection欠落・未割当で推奨・影響・根拠・Admin・Map/Requestリンクを捏造しない。:265は明示Admin入力で正反対の条件。
- 報告（未検証）: human-gates/render.integration.test.ts:265 A: Project Admin明示・未割当時の担当先、escalation理由表示と判断form非表示。:239にはroleがなく同境界の対照入力。
- 報告（未検証）: human-gates/render.integration.test.ts:289 A: 任意stringの & と <script> をescaped表示しscript要素なし。実browserのスクリプト実行は観測していない。
- 報告（未検証）: human-gates/render.integration.test.ts:302 U: target→evidence→判断→choiceの順序。:127はformContext順序を別fixtureで検査し、同じ順序保証ではない。
- 報告（未検証）: human-gates/render.integration.test.ts:328 U: 共通h1と旧breadcrumb等非表示。固定ナビ表示の契約と同一境界の代替は未確認。
- 報告（未検証）: human-gates/render.integration.test.ts:338 A: 自分担当Gateを他人担当より先にし要対応表示。requirements/09-interface-and-artifacts.md:57-58。D併記: indexOf順序のみでは自分の文字列欠落(-1)と他人存在を誤って通す。
- 報告（未検証）: human-gates/render.integration.test.ts:356 A＋D: APPROVED/REJECTED/CANCELED/EXPIRED各入力で閉鎖説明、非担当理由ではないことを確認。操作非表示のassertは旧文言 'Human Gateを判断' しか見ず、実フォーム名 '判断を記録' の混入は検出しない。期限切れ自動処理を提供しない要件(requirements/07-conflict-and-gates.md:311)は既存EXPIRED入力の互換性が不要だとまでは証明しない。
- 報告（未検証）: human-gates/render.integration.test.ts:369 A: 初回load失敗でエラー・再試行・gate ID不在。:647は競合後失敗と復帰で入力経路が異なる。clickで再試行成功することは本caseでは未検証。
- 報告（未検証）: human-gates/render.integration.test.ts:383 U: evidence description表示、IDとversion非表示。:441は別のnested metadata入力なので完全代替未証明。名前にあるC4 RETURNの送信契約はこのassertでは検証しない(D)。
- 報告（未検証）: human-gates/render.integration.test.ts:398 A: 未割当と操作非表示の説明、担当変更先なし。:239は仕様競合入力で追加条件が異なる。操作要素そのものの欠如は未assert(D)。
- 報告（未検証）: human-gates/render.integration.test.ts:412 A: displayContextで承認内容・担当者名・Task名とProject内リンクを表示し主要領域でIDを隠す。:433は名前欠落時の対照で代替ではない。
- 報告（未検証）: human-gates/render.integration.test.ts:433 A: 表示名なしでTask/人名取得失敗を示しIDを名前に偽装しない。:412は名前あり。
- 報告（未検証）: human-gates/render.integration.test.ts:441 A: nested target/evidence/historyから判断材料を表示し内部ID・kind・version・raw keyを隠す。:383は単一evidenceの入力で観測が異なる。
- 報告（未検証）: human-gates/render.integration.test.ts:455 A: OPEN通常/再提出/未割当/未割当+再提出、APPROVED未割当、REJECTED再提出の6組で一覧・詳細badgeと再提出時の判断待ち非表示を検査。
- 報告（未検証）: human-gates/render.integration.test.ts:559 A: operation success/conflict/failureの3通り、後着の古いoperationが新readのgate・actor・display・draftを上書きせず、古いconflictが再読込せず、次のversion 9 RETURN送信が可能。同期hook shimとmock APIでserver保証ではない。
- 報告（未検証）: human-gates/render.integration.test.ts:598 A: gate切替でdraft消去、captured旧change/submit拒否、再読込後選択維持とversion 2 RETURN payload。実DOMのイベント配送ではない。
- 報告（未検証）: human-gates/render.integration.test.ts:623 A: 同Projectのread失敗でlast-goodとdraftを保持、Project切替時に旧内容・旧operation結果を隠し新Projectで空draft。:559は同Projectの成功readと異なる。
- 報告（未検証）: human-gates/render.integration.test.ts:647 A: conflict後に旧inboxを隠し、refresh失敗・retryで選択維持、draft初期化、version 7再送。mock conflictでありserverの競合検出は未実証。
- 報告（未検証）: human-gates/render.integration.test.ts:675 A: 同じcaptured handlerを即時2回呼んでもAPI呼び出し1回、ESCALATEのtargetApproverId nullとversion 2、成功表示。UI重複防止でありserver idempotencyの検証ではない。
- 報告（未検証）: human-gates/render.integration.test.ts:692 A: success/failure × read先/operation先の4組で同scope snapshot維持、成功とread失敗併存、失敗時は後着error優先。:623は異なるread/operation順序を網羅しない。
- 報告（未検証）: human-gates/render.integration.test.ts:731 A: 初回pending→空成功→後続read失敗で空結果とエラーを維持し初回失敗扱いしない。:369は初回失敗、:623は非空last-goodで異なる。

## Follow-up

- 全ケースのA/B/E/Fを確定するには、対象ごとの既存テスト本文と正式Ticket・互換参照を読み、同じ入力・観測・故障検出を比較する追加の読み取り調査が必要。
- Aは静的な暫定判定であり、特にrender.integration.test.tsxとの重複、およびC候補の公開仕様上の必要性を確認してほしい。
