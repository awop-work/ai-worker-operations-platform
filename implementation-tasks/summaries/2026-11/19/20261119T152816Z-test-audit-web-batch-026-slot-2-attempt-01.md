# test-audit-web-batch-026 実行Summary

- Task: test-audit-web-batch-026
- Worker: slot-2
- Attempt: 2ac608e6-02cc-488e-aaf9-566bc755af70
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:28:16.681Z

## 実行結果

静的監査: tests/request-contract-approval.test.ts は test 宣言33件、ループで登録される実行時ケース38件。主分類は A 22、U 16、B/C/D/E/F 各0。Aは対象境界の重要な検出を評価したもので、リポジトリ全体や他所有Repositoryに同等検出が存在しない証明ではない。Uは契約の必要性または同一境界・故障を検出する代替の有無を十分に確定できないもの。実行状態と検出価値は重なり得るため、CI対象であることはAを証明せず、逆に未実行なら価値分類とDが併存し得る。

## 変更Path

- なし

## 検証

- 静的読取のみ: package.json、tsconfig.test.json、.github/workflows/ci.yml、対象テスト、関連UIテスト、requirements/03-request-contract.md: テスト実行は禁止されているため未実行。実行成功、実際のCI到達、テストの安定性は未検証。指定baseline以降の変更を示す証拠は確認していないが、現在のHEADや作業差分を独立検証する手段は使用していない。

## Findings

- 報告（未検証）: CI経路: .github/workflows/ci.yml:3-7,17-20,59-60 はPRおよびmainへのpushで self-hosted runner の npm run check を呼ぶ。package.json:16-17 は lint、typecheck 成功後に test を実行し、tsconfig.test.json:10-14 で tests/**/*.ts をコンパイル後、dist-test/tests/*.test.js を node --test で実行する。前段失敗・runner不在等では到達しないが、常に不成立な条件は確認できず D としない。CI実行履歴・成功は未確認。
- 報告（未検証）: 登録展開: :832 は REQUEST_PLAN_CONTROL_STALE、DUPLICATE、CONFLICT の3件、:997 は namesAvailable=true/false の2件、:1048 は stale=false/true の2件、:1111 は reapproval=false/true の2件。他のforは登録ではなく単一テスト内の複数入力。
- 報告（未検証）: 内部入力展開: :52 は6 status × 16 withdrawal組合せ=96検査、:99 はalias4組、:172 は不正question5組、:559 はRequest変更3組とContract版変更、:889 は不正answeredQuestions5組、:924 は旧/assessment付き2組、:934 は不正assessment7組。:948の表示ラベル列挙も単一テスト内の複数assertion。
- 報告（未検証）: 根拠となる仕様: requirements/03-request-contract.md:70-82 は会話・保存済み質問・再取得、:130-140 は承認前の非公開、:173-181 はRepository判断の表示と変更範囲維持、:185-199 はRequesterの承認と版の保護を定める。Web側UI制御はサーバ認可の代替ではない。
- 報告（未検証）: tests/request-contract-approval.test.ts:52「withdrawal presence and private-prior table」U: 96組で受理DTOの完全性、不要項目除去・freeze、拒否時INVALID_RESPONSEを検査。特定の許容表と凍結保証の必要性や同一境界の代替は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:99「approval aliases and permissive ID boundary」U: 欠落、旧alias、null fallback、現行優先の4組とスラッシュ入りID、alias除去・freezeを検査。互換契約の現行性・重複は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:126「exact R72 conversation projection」U: QUESTION/ANSWER 2件と保存済みquestionのDTOを完全比較。R72の同一投影を検出する別テストの十分性は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:172「missing, malformed, or duplicate unresolved question data」U: 欠落、answerMethod不正、重複、createdAt欠落/不正をINVALID_RESPONSEとして拒否。同一parser境界の代替網羅性は未確認。
- 報告（未検証）: tests/request-contract-approval.test.ts:190「selects a saved question ID and refreshes it after answering」A: 複数質問表示、選択したID送信、事前読取と再取得、回答済み表示、選択肢除去、本文と成功表示を確認。保存質問への回答フローを検出。
- 報告（未検証）: tests/request-contract-approval.test.ts:267「selected question expired」A: 送信前に質問が消えた場合、POSTせず成功表示を出さず、更新警告と回答済み状態を表示する。
- 報告（未検証）: tests/request-contract-approval.test.ts:368「forged response exception」A: 応答読取中の偽造アクセス拒否例外をUNAVAILABLEへ変換し、元例外やprivateDetailを返さない。
- 報告（未検証）: tests/request-contract-approval.test.ts:470「failed read through loading on reload」A: 読取失敗表示から再読込・loading・readyまでの回復と表示排他を検査する。
- 報告（未検証）: tests/request-contract-approval.test.ts:504「private request data is hidden from another user」A: 未承認Requestは別ユーザーに非表示、本人には表示し、承認後は別ユーザーも表示可能なUI判定を検査。サーバ認可の証明ではない。
- 報告（未検証）: tests/request-contract-approval.test.ts:510「approval preconditions」A: 他者拒否、準備前状態拒否、本人の待機状態許可を検査。サーバ認可の代替ではない。
- 報告（未検証）: tests/request-contract-approval.test.ts:528「changed contract version is stale」A: Contract版変更/nullをstaleとし、snapshot送信不可、同一版では可とする。
- 報告（未検証）: tests/request-contract-approval.test.ts:559「changed Request identity, version or state」A: requestId、version、status変更とContract versionNumber変更の各snapshotを拒否する。
- 報告（未検証）: tests/request-contract-approval.test.ts:578「answer submission reads the CSRF cookie contract」A: 回答のURL、questionId付きbody、CSRF header、same-origin credentials、no-store、応答bodyをBrowser API境界で検査。
- 報告（未検証）: tests/request-contract-approval.test.ts:618「additional input as a normal message」A: questionIdなし入力をQUESTIONとして送信し、questionIdを含めないbodyを検査する。
- 報告（未検証）: tests/request-contract-approval.test.ts:633「stops before POST without the CSRF cookie」A: cookie欠落でCSRF_TOKEN_MISSINGを返しfetchしないことを検査する。
- 報告（未検証）: tests/request-contract-approval.test.ts:676「optional initial-plan and control projections」U: 任意Task Plan、controlStateのoperation補完、review権限、approvalCycleの取得を検査。個々の投影で同一故障を検出する代替と契約上の独自性は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:705「opaque conversation 409」U: 名前に加えRequest読取503のRUNNER_WAITINGと、会話送信409の汎用CONFLICT・reason欠落も検査。複数境界を含み同等代替の有無は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:730「reads and reviews a Task Plan through the C16 routes」A: Requestとplanの読取、review POSTのURL・CSRF・expectedPlanVersion・body、および再承認結果を検査する。
- 報告（未検証）: tests/request-contract-approval.test.ts:786「uncreated Task Plan in the waiting projection」U: taskPlan=nullとcanReviewPlan=falseのAPI応答を保持。scope.integration.test.ts:745 はUIでwaitingを確認するが、同一API入力境界ではなくBの代替とは言えない。
- 報告（未検証）: tests/request-contract-approval.test.ts:796「C16 access and unavailable responses」U: plan GETの404→NOT_FOUND、reviewの403→ACCESS_DENIED、plan GETの503→UNAVAILABLEを検査。同一故障の代替調査が不足。
- 報告（未検証）: tests/request-contract-approval.test.ts:833「approval REQUEST_PLAN_CONTROL_STALE 409 is not inferred as stale」U: 409 errorをreasonなしCONFLICTへ変換。同じ結果でも各エラー値の互換上の必要性は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:833「approval DUPLICATE 409 is not inferred as stale」U: DUPLICATEを汎用CONFLICTとして扱う。:705は会話送信であり承認APIと同一境界ではない。
- 報告（未検証）: tests/request-contract-approval.test.ts:833「approval CONFLICT 409 is not inferred as stale」U: CONFLICTをreasonなし汎用CONFLICTとして扱う。承認APIの別検出の有無は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:853「replyPending and malformed pending state」U: trueを保持し文字列'true'をINVALID_RESPONSEで拒否。UI表示テストとAPIパース境界は異なり、同一故障の代替は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:865「answered questions remain in the timeline」A: 再読込後の回答済み質問をチェック付き表示し再選択を防ぎ、未回答質問も残す利用者フローを検査する。
- 報告（未検証）: tests/request-contract-approval.test.ts:889「answered questions and overlapping question states」U: 正常な回答済みprojectionと、未回答との重複、不正型、重複、日付欠落/不正を拒否。同一parser故障を検出する代替は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:924「assessments and legacy contracts」U: assessmentsなし旧契約と4判断を含む現行契約の読取を完全比較。互換性を考慮しFとはせず、同一境界の代替は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:934「malformed assessment data」U: null、文字列、未知decision、重複、親参照path、不正criterion index、REFERENCE_ONLYの変更要求を拒否。共有parserを別境界で検査する可能性はあるが同一API境界の代替は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:948「review shows named repositories」A: 4種の判断、Repository名、理由、範囲、criterionを表示し内部IDを表示せず、閲覧時に承認や対象変更がないことを検査。
- 報告（未検証）: tests/request-contract-approval.test.ts:978「repository IDs when names are unavailable」A: 名前取得エラー時に警告を表示し内部IDを隠しつつ理由を表示する。
- 報告（未検証）: tests/request-contract-approval.test.ts:998「legacy review with names true」A: 旧契約で名前が利用可能なとき名前とscopeを表示し、禁止範囲と内部UUIDを隠し元契約を変更しない。
- 報告（未検証）: tests/request-contract-approval.test.ts:998「legacy review with names false」A: 名前不明時に代替表示し、scopeは保持しながら禁止範囲と内部UUIDを隠し元契約を変更しない。
- 報告（未検証）: tests/request-contract-approval.test.ts:1024「repository names use existing project settings read」U: settings URLと名前抽出、403と他Project応答の拒否を検査。project-settings側の類似検査との入力境界・観測結果の一致は未確定。
- 報告（未検証）: tests/request-contract-approval.test.ts:1049「specification dialog approves only after an explicit click and closes」A: 表示だけでは承認せず、明示クリックで1回承認、dialogを閉じ成功表示する。
- 報告（未検証）: tests/request-contract-approval.test.ts:1049「specification dialog refuses a stale version」A: クリック後の読取で版が変わった場合は承認せず、dialogを閉じstaleを表示する。
- 報告（未検証）: tests/request-contract-approval.test.ts:1077「access loss during the approval read」A: 承認前読取が404になった場合にprivate会話とdialogを消去し、承認せず非表示を通知する。
- 報告（未検証）: tests/request-contract-approval.test.ts:1112「initial approval success follows automatic Plan arrival」A: 明示承認後の再読取・承認、初期計画準備表示、poll後の計画表示と完了文言を検査。scope.integration.test.ts:541 は承認済み状態からのPlan到着のみで、承認操作と表示遷移を同一条件で検出しない。
- 報告（未検証）: tests/request-contract-approval.test.ts:1112「reapproval success follows automatic Plan arrival」A: 再承認ボタン、承認前読取・承認、再確認中表示、poll後の計画表示を検査。

## Follow-up

- U分類は、正式Ticket・公開DTO契約と同一入力境界／観測結果／故障を検出する候補テストを照合して確定する。削除対象とは判断しない。
