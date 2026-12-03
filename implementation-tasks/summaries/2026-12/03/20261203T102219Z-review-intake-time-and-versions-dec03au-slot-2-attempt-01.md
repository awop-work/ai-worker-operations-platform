# review-intake-time-and-versions-dec03au 実行Summary

- Task: review-intake-time-and-versions-dec03au
- Worker: slot-2
- Attempt: 0eba3147-3ffb-4a61-acbf-35f043e00368
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:22:19.618Z

## 実行結果

旧 26d9455 と Rust 81a55d6 の通常の会話結果受付について、時刻・版の判定、既存 fixture、入口、観測列を読み取った。条件の実行はしていない。

## 変更Path

- なし

## 検証

- 指定コミットの git show / git grep と、指定された parity 文書の読取り: 完了。条件実行、DB操作、テスト実行は行っていない。

## Findings

- 報告（未検証）: 観察・時刻: 旧 src/control-server/request/request-intake-result-ingress.ts:267 は resolvedQuestions の answerSequence から依頼者メッセージを取得し、276 行で answer.createdAt <= question.createdAt を INVALID とする。Rust crates/awop-control-plane/src/runner_conversation_decisions.rs:68-101 は OPEN 質問の created_at と、依頼者による非空メッセージの時刻を比較し、answer > created の場合だけ通す。したがって比較式上、回答が質問と同時刻・質問より前なら不成立、後ならこの時刻条件を満たす。ほかの検証もあるため、これだけで最終応答は確定しない。
- 報告（未検証）: 観察・時刻の対象: Rust の回答時刻は crates/awop-control-plane/src/request_conversation_write.rs:192-199 で会話履歴から作る。通常メッセージを resolvedQuestions で関連付ける経路であり、質問の answered_at を比較する式ではない。明示的 REQUEST_ANSWER は別の分岐で、旧 request-intake-result-ingress.ts:280-295、Rust runner_conversation_decisions.rs:105-112 が質問を解決する。草案時の answered_at IS NOT NULL による解決も別処理である（旧同ファイル:333-339、Rust runner_conversation_contract_draft.rs:171-204）。
- 報告（未検証）: 観察・発行版: 旧 request-intake-result-ingress.ts:94-95 は command.requestVersion と result.requestVersion が発行済み context.request.requestVersion に一致すること、同:120-123 は現在の requests.version と status が context に一致することを要求する。Rust request_conversation_write.rs:127-190 は現在の文脈を再構成して発行済み文脈と比較し、runner_conversation_decisions.rs:52-62 は snapshot の requestVersion と現在の requests.version、および status を比較する。旧は同:359-362 で草案保存時の現在版を渡し、contract-draft-repository.ts:982-983 は新規保存時に一致を要求する。Rust runner_conversation_contract_draft.rs:82-98,248-255 は状態に応じた版を算出して保存する。
- 報告（未検証）: 観察・保存済み草案の版: 旧 contract-draft-repository.ts:1131-1153 の readCurrent は親 Request の状態と expectedRequestVersion を確認するが、選択した草案行の requestVersion と親の版を比較していない。Rust request_conversation_intake.rs:75-85 も DRAFT の proposal を選び、草案の request_version を読み取らない。発行済み命令の Request 版と、保存済み草案行の request_version は別の比較対象として記録する必要がある。
- 報告（未検証）: 提案・最小準備: 旧 tests/integration/request-intake-conversation.test.ts:39-107 の fixture() は依頼、権限、Runner・Session・Binding、Map・Evidence と production composition を作る。時刻条件には同:1574-1586 の ordinaryAnswerFixture() を再利用し、質問を正式に作成し、通常の依頼者メッセージを送って claim した command と resolvedQuestions を得る。同:1616-1644 には質問の createdAt を後にずらす既存例がある。同:148-174 の contract() と deliver() は v3 の impactAnalysis を補って草案結果を構成する。fixture は旧テスト内の関数であり、Rust HTTP 試験でそのまま呼べることは確認していない。
- 報告（未検証）: 提案・入口: 旧は tests/integration/request-intake-conversation.test.ts:78-105 の Web conversation POST、production の conversationTransport.claim と deliver を起点にできる。Rust の通常 HTTP は crates/awop-control-plane/src/browser_requests.rs:58,74 の /api/projects/{projectId}/requests/{requestId}/conversation、runner_session.rs:82 の POST /api/runner/v1/conversation/claim、runner_conversation_delivery.rs:23 の POST /api/runner/v1/conversation/results。Rust の結果処理は同:325-345 から現在文脈と decision を検証する。既存 parity 文書 docs/migrations/rust/2026-11-30-parity/request-intake-oracles.md は両版の HTTP と専用 PostgreSQL を使った過去の比較を記録しているが、今回の条件を実行した証拠ではない。
- 報告（未検証）: 提案・DB観測: 対象 project_id と request_id で、conversation_messages の conversation_message_id、author_user_id、sequence、body の非空性、created_at、clarifying_questions の clarifying_question_id、status、version、created_at、answered_at、resolved_at、requests の status・version、contract_drafts の request_version・status・proposal・content_digest、contract_versions の件数、request_conversation_commands の command 内 requestVersion と requestIntakeContext、request_conversation_results の processing_status・application_notice を比較する。時刻条件は質問 created_at と対象依頼者メッセージ created_at を同じ精度で設定し、他の条件を固定する。
- 報告（未検証）: 未解決: HTTP 応答、受領記録、草案・質問の最終状態は、同時刻・前・後および現行・古い各条件で未実行である。版を古くする位置が発行済み command/result の版か保存済み contract_drafts.request_version かで別の試験になる。

## Follow-up

- なし
